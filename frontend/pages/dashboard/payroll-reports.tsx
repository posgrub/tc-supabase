import ProtectedRoute from '../../components/auth/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { useState, useEffect } from 'react';
import { fetchData } from '@/lib/api';
import React from 'react';
import { DateTime } from 'luxon';
import { PermissionPageTemplate } from '../../components/templates/PermissionPageTemplate';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

function formatTime(dateStr: string) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
function formatDate(dateStr: string) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
}
function toFixed2(val: number | string) {
  return Number(val || 0).toFixed(2);
}

function PayrollReportsContent({ canEdit = false }: { canEdit?: boolean }) {
  const { user, restaurant, userAccess } = useAuth();
  const [dateRange, setDateRange] = useState<{ from: string; to: string }>({ from: '', to: '' });
  const [report, setReport] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState<any>(null);
  const [groupBy, setGroupBy] = useState<'job' | 'server'>('job');

  useEffect(() => {
    async function fetchSettingsAndSetPayPeriod() {
      if (!restaurant?.restaurant_id) return;
      const token = localStorage.getItem('token');
      try {
        const res = await fetch(`/api/restaurant-settings/${restaurant.restaurant_id}`, {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const data = await res.json();
          // Calculate current pay period
          if (data.continuous_start_date && data.continuous_length) {
            const start = DateTime.fromISO(data.continuous_start_date);
            const length = Number(data.continuous_length);
            const today = DateTime.now().startOf('day');
            const daysSinceStart = Math.floor(today.diff(start, 'days').days);
            const periodsSinceStart = Math.floor(daysSinceStart / length);
            const periodStart = start.plus({ days: periodsSinceStart * length });
            const periodEnd = periodStart.plus({ days: length - 1 });
            setDateRange({
              from: periodStart.toISODate() || '',
              to: periodEnd.toISODate() || '',
            });
          }
        }
      } catch (err) {
        // ignore
      }
    }
    fetchSettingsAndSetPayPeriod();
  }, [restaurant]);

  if (!user || !restaurant || !userAccess) return null;

  // Group by job, then by employee (with ID)
  function groupData(data: any[]): Record<string, Record<string, any[]>> {
    if (groupBy === 'job') {
      const jobs: Record<string, Record<string, any[]>> = {};
      data.forEach((row: any) => {
        const job = row.jobs?.name || row.job_title || 'Unknown Job';
        const emp = row.employees
          ? `${row.employees.first_name} ${row.employees.last_name} (${row.employees.employee_id})`
          : row.employee_name || 'Unknown Employee';
        if (!jobs[job]) jobs[job] = {};
        if (!jobs[job][emp]) jobs[job][emp] = [];
        jobs[job][emp].push(row);
      });
      return jobs;
    } else {
      // groupBy === 'server'
      const servers: Record<string, Record<string, any[]>> = {};
      data.forEach((row: any) => {
        const emp = row.employees
          ? `${row.employees.first_name} ${row.employees.last_name} (${row.employees.employee_id})`
          : row.employee_name || 'Unknown Employee';
        const job = row.jobs?.name || row.job_title || 'Unknown Job';
        if (!servers[emp]) servers[emp] = {};
        if (!servers[emp][job]) servers[emp][job] = [];
        servers[emp][job].push(row);
      });
      return servers;
    }
  }

  // Calculate subtotals for an employee
  function calcEmployeeTotals(rows: any[]): { hours: number; reg: number; ot: number; tot: number; w: number; d: number; b: number } {
    let hours = 0, reg = 0, ot = 0, tot = 0, w = 0, d = 0, b = 0;
    rows.forEach((r: any) => {
      hours += Number(r.total_hours || 0);
      reg += Number(r.regular_pay || 0);
      ot += Number(r.overtime_pay || 0);
      tot += Number(r.total_pay || 0);
      w += Number(r.weekly_overtime || 0);
      d += Number(r.daily_overtime || 0);
      b += Number(r.double_overtime || 0);
    });
    return { hours, reg, ot, tot, w, d, b };
  }

  // Calculate grand totals
  function calcGrandTotals(jobs: Record<string, Record<string, any[]>>): { hours: number; reg: number; ot: number; tot: number; w: number; d: number; b: number } {
    let hours = 0, reg = 0, ot = 0, tot = 0, w = 0, d = 0, b = 0;
    Object.values(jobs).forEach((empMap: Record<string, any[]>) => {
      Object.values(empMap).forEach((rows: any[]) => {
        const t = calcEmployeeTotals(rows);
        hours += t.hours; reg += t.reg; ot += t.ot; tot += t.tot; w += t.w; d += t.d; b += t.b;
      });
    });
    return { hours, reg, ot, tot, w, d, b };
  }

  // Helper: Reallocate weekly overtime per employee per week, using pay/rate from timecard
  function reallocateWeeklyOvertime(timecards: any[], weeklyThreshold = 40) {
    // Sort by time_in
    const sorted = [...timecards].sort((a, b) => new Date(a.time_in).getTime() - new Date(b.time_in).getTime());
    let runningTotal = 0;
    return sorted.map(tc => {
      const hours = Number(tc.total_hours || 0);
      let reg = 0, ot = 0;
      if (runningTotal < weeklyThreshold) {
        if (runningTotal + hours <= weeklyThreshold) {
          reg = hours;
          ot = 0;
        } else {
          reg = weeklyThreshold - runningTotal;
          ot = hours - reg;
        }
      } else {
        reg = 0;
        ot = hours;
      }
      runningTotal += hours;
      // Use pay/rate from timecard
      return {
        ...tc,
        report_regular_hours: reg,
        report_ot_hours: ot,
        report_regular_pay: reg * Number(tc.pay_rate),
        report_ot_pay: ot * Number(tc.weekly_ot_rate || tc.pay_rate),
      };
    });
  }

  // --- Overtime reallocation for reporting ---
  // Group timecards by employee, then by week
  function groupByEmployeeAndWeek(data: any[]): Record<string, Record<string, any[]>> {
    const byEmp: Record<string, Record<string, any[]>> = {};
    data.forEach(tc => {
      const emp = tc.employees
        ? `${tc.employees.first_name} ${tc.employees.last_name} (${tc.employees.employee_id})`
        : tc.employee_name || 'Unknown Employee';
      // Week key: ISO week start (Monday)
      const dt = DateTime.fromISO(tc.time_in);
      let weekStart: string = dt.isValid ? dt.startOf('week').toISODate() || 'unknown-week' : 'unknown-week';
      if (!byEmp[emp]) byEmp[emp] = {};
      if (!byEmp[emp][weekStart]) byEmp[emp][weekStart] = [];
      byEmp[emp][weekStart].push(tc);
    });
    return byEmp;
  }

  // Apply reallocation to all timecards before grouping for display
  let reallocatedReport = [] as any[];
  const empWeekMap = groupByEmployeeAndWeek(report);
  Object.values(empWeekMap).forEach(weekMap => {
    Object.values(weekMap).forEach((tcs: any[]) => {
      reallocatedReport.push(...reallocateWeeklyOvertime(tcs));
    });
  });

  // Use reallocatedReport for display
  const filteredReport = reallocatedReport.filter(r => {
    if (!r.time_in || !r.time_out || !dateRange.from || !dateRange.to) return false;
    const timeIn = new Date(r.time_in);
    const from = new Date(dateRange.from);
    const to = new Date(dateRange.to);
    to.setHours(23, 59, 59, 999); // include the whole 'to' day
    return timeIn >= from && timeIn <= to;
  });
  const jobs = groupData(filteredReport);
  const grand = calcGrandTotals(jobs);

  // Use pay/rate from timecard in splitTimeCardToPayLines, and avoid double-counting OT
  function splitTimeCardToPayLines(tc: any) {
    const lines = [];
    const totalHours = Number(tc.total_hours || 0);
    const dailyOT = Number(tc.daily_overtime || 0);
    const doubleOT = Number(tc.double_overtime || 0);
    const sixthOT = Number(tc.sixth_day_overtime || 0);
    const seventhOT = Number(tc.seventh_day_overtime || 0);
    const weeklyOT = Number(tc.report_ot_hours || 0) - (dailyOT + doubleOT + sixthOT + seventhOT);
    // Calculate regular hours as total minus all OT hours
    const regularHours = totalHours - dailyOT - doubleOT - sixthOT - seventhOT - Math.max(weeklyOT, 0);
    // Regular (from reallocation)
    if (regularHours > 0) {
      lines.push({
        ...tc,
        pay_type: '',
        hours: regularHours,
        rate: tc.pay_rate,
        pay: regularHours * Number(tc.pay_rate),
        ot_type: '',
      });
    }
    // Daily OT (from backend)
    if (dailyOT > 0) {
      lines.push({
        ...tc,
        pay_type: 'D',
        hours: dailyOT,
        rate: tc.daily_ot_rate,
        pay: dailyOT * Number(tc.daily_ot_rate),
        ot_type: 'D',
      });
    }
    // Double OT (from backend)
    if (doubleOT > 0) {
      lines.push({
        ...tc,
        pay_type: 'B',
        hours: doubleOT,
        rate: tc.double_ot_rate,
        pay: doubleOT * Number(tc.double_ot_rate),
        ot_type: 'B',
      });
    }
    // 6th Day OT (from backend)
    if (sixthOT > 0) {
      lines.push({
        ...tc,
        pay_type: '6',
        hours: sixthOT,
        rate: tc.sixth_day_ot_rate,
        pay: sixthOT * Number(tc.sixth_day_ot_rate),
        ot_type: '6',
      });
    }
    // 7th Day OT (from backend)
    if (seventhOT > 0) {
      lines.push({
        ...tc,
        pay_type: '7',
        hours: seventhOT,
        rate: tc.seventh_day_ot_rate,
        pay: seventhOT * Number(tc.seventh_day_ot_rate),
        ot_type: '7',
      });
    }
    // Weekly OT (from reallocation, only if not already counted in daily/double/6th/7th)
    if (weeklyOT > 0) {
      lines.push({
        ...tc,
        pay_type: 'W',
        hours: weeklyOT,
        rate: tc.weekly_ot_rate || tc.pay_rate,
        pay: weeklyOT * Number(tc.weekly_ot_rate || tc.pay_rate),
        ot_type: 'W',
      });
    }
    return lines;
  }

  // Helper to sum job subtotals for an employee (avoids double-counting OT)
  function calcEmployeeGrandTotalsFromJobSubtotals(jobMap: Record<string, any[]>): { hours: number; reg: number; ot: number; tot: number } {
    let hours = 0, reg = 0, ot = 0, tot = 0;
    Object.values(jobMap).forEach((rows: any[]) => {
      const t = calcEmployeeTotals(rows);
      hours += t.hours;
      reg += t.reg;
      ot += t.ot;
      tot += t.tot;
    });
    return { hours, reg, ot, tot };
  }

  async function runReport() {
    if (!canEdit) return;
    
    setLoading(true); setError('');
    try {
      if (!restaurant) throw new Error('No restaurant selected');
      const url = `/api/timecards/${restaurant.restaurant_id}?from=${dateRange.from}&to=${dateRange.to}`;
      const data = await fetchData(url);
      setReport(data);
    } catch (e: any) {
      setError(e.message || 'Failed to fetch report');
    } finally {
      setLoading(false);
    }
  }

  // Export to Excel handler
  function handleExportExcel() {
    // Grouped export by employee, matching on-screen report
    const sheetData: any[][] = [];
    sheetData.push(['Payroll Report']);
    sheetData.push(['']);
    let grandHours = 0, grandReg = 0, grandOT = 0, grandTot = 0;
    Object.entries(jobs).forEach(([emp, jobMap]) => {
      // Get ID1/ID2 from first row with values
      let id1 = '', id2 = '';
      let allPayLines: any[] = [];
      Object.values(jobMap).forEach((rows: any[]) => {
        rows.forEach((r: any) => {
          if (!id1 && r.employees?.id1) id1 = r.employees.id1;
          if (!id2 && r.employees?.id2) id2 = r.employees.id2;
          const payLines = splitTimeCardToPayLines(r);
          allPayLines.push(...payLines.map(line => ({...line, employee: r.employees})));
        });
      });
      // Sort by date ascending
      allPayLines.sort((a, b) => {
        const aDate = a.time_in ? new Date(a.time_in).getTime() : 0;
        const bDate = b.time_in ? new Date(b.time_in).getTime() : 0;
        return aDate - bDate;
      });
      // Employee header
      sheetData.push([
        emp,
        id1 ? `ID1: ${id1}` : '',
        id2 ? `ID2: ${id2}` : '',
        '', '', '', '', '', '', '', '', '', ''
      ]);
      // Table headers
      const headers = [
        'Job', 'Date In', 'Date Out', 'Time In', 'Time Out', 'Breaks', 'Hours', 'Rate', 'Reg Pay', 'OT Pay', 'Total Pay', 'OT Type'
      ];
      sheetData.push(headers);
      // Data rows
      let empHours = 0, empReg = 0, empOT = 0, empTot = 0, empOTHours = 0, empOTTypes = new Set();
      allPayLines.forEach(line => {
        sheetData.push([
          line.jobs?.name || line.job_title || '',
          line.time_in ? formatDate(line.time_in) : '',
          line.time_out ? formatDate(line.time_out) : '',
          formatTime(line.time_in),
          formatTime(line.time_out),
          '', // Breaks (add if you want to show break times)
          Number(line.hours || 0),
          Number(line.rate || 0),
          line.pay_type === '' ? Number(line.pay || 0) : '',
          line.pay_type !== '' ? Number(line.pay || 0) : '',
          Number(line.pay || 0),
          line.ot_type || ''
        ]);
        empHours += Number(line.hours || 0);
        empReg += line.pay_type === '' ? Number(line.pay || 0) : 0;
        empOT += line.pay_type !== '' ? Number(line.pay || 0) : 0;
        empTot += Number(line.pay || 0);
        empOTHours += line.pay_type !== '' ? Number(line.hours || 0) : 0;
        if (line.pay_type !== '' && line.ot_type) empOTTypes.add(line.ot_type);
      });
      // Employee totals row
      sheetData.push([
        `Totals ${emp}`,'','','','','',
        empHours, '', empReg, empOT, empTot,
        empOTHours > 0 ? `${empOTHours} -${Array.from(empOTTypes).join(',')}` : ''
      ]);
      sheetData.push(['']); // Blank row between employees
      grandHours += empHours;
      grandReg += empReg;
      grandOT += empOT;
      grandTot += empTot;
    });
    // Grand totals row
    sheetData.push([
      'Grand Totals','','','','','',
      grandHours, '', grandReg, grandOT, grandTot, ''
    ]);
    // Create worksheet
    const ws = XLSX.utils.aoa_to_sheet(sheetData);
    // Bold title, headers, and totals
    ws['A1'].s = { font: { bold: true, sz: 16 } };
    for (let r = 0; r < sheetData.length; r++) {
      if (sheetData[r][0] && (String(sheetData[r][0]).startsWith('Totals') || String(sheetData[r][0]).startsWith('Grand Totals'))) {
        for (let c = 0; c < sheetData[r].length; c++) {
          const cell = XLSX.utils.encode_cell({ r, c });
          if (ws[cell]) ws[cell].s = { font: { bold: true } };
        }
      }
      // Bold headers
      if (sheetData[r][0] === 'Job') {
        for (let c = 0; c < sheetData[r].length; c++) {
          const cell = XLSX.utils.encode_cell({ r, c });
          if (ws[cell]) ws[cell].s = { font: { bold: true } };
        }
      }
    }
    // Auto-width columns
    ws['!cols'] = (sheetData[2] || []).map((h, i) => {
      const maxLen = Math.max(
        String(h || '').length,
        ...sheetData.map(row => (row[i] ? String(row[i]).length : 0))
      );
      return { wch: Math.min(Math.max(maxLen + 2, 10), 30) };
    });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Payroll Report');
    XLSX.writeFile(wb, 'payroll_report.xlsx');
  }

  // Export to PDF handler
  function handleExportPDF() {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(18);
    doc.text('Payroll Report', 14, 14);
    let y = 22;
    Object.entries(jobs).forEach(([emp, jobMap]) => {
      // Get ID1/ID2 from first row with values
      let id1 = '', id2 = '';
      Object.values(jobMap).forEach((rows: any[]) => {
        rows.forEach((r: any) => {
          if (!id1 && r.employees?.id1) id1 = r.employees.id1;
          if (!id2 && r.employees?.id2) id2 = r.employees.id2;
        });
      });
      // Add group header (employee or job name) above each table, with ID1/ID2 if present, not bold or oversized
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      let headerText = emp;
      if (id1) headerText += `   ID1: ${id1}`;
      if (id2) headerText += `   ID2: ${id2}`;
      doc.text(headerText, 14, y + 6);
      y += 8;

      // Prepare allPayLines and dataRows for this group
      let allPayLines: any[] = [];
      Object.values(jobMap).forEach((rows: any[]) => {
        rows.forEach((r: any) => {
          const payLines = splitTimeCardToPayLines(r);
          allPayLines.push(...payLines.map(line => ({...line, employee: r.employees, empName: emp})));
        });
      });
      // Sort by date ascending
      allPayLines.sort((a, b) => {
        const aDate = a.time_in ? new Date(a.time_in).getTime() : 0;
        const bDate = b.time_in ? new Date(b.time_in).getTime() : 0;
        return aDate - bDate;
      });
      // Prepare dataRows for the table
      let prevKey = '';
      let headers: string[];
      let dataRows: any[][];
      if (groupBy === 'job') {
        headers = [
          'Job', 'Employee', 'Date In', 'Date Out', 'Time In', 'Time Out', 'Hours', 'Rate', 'Reg Pay', 'OT Pay', 'Total Pay', 'OT Type'
        ];
        dataRows = allPayLines.map(line => {
          const currKey = [
            line.jobs?.name || line.job_title || '',
            // Use actual employee name, not empName
            line.employee?.first_name && line.employee?.last_name
              ? `${line.employee.first_name} ${line.employee.last_name}`
              : '',
            line.time_in ? formatDate(line.time_in) : '',
            line.time_out ? formatDate(line.time_out) : '',
            formatTime(line.time_in),
            formatTime(line.time_out)
          ].join('|');
          const showFull = currKey !== prevKey;
          prevKey = currKey;
          return [
            showFull ? (line.jobs?.name || line.job_title || '') : '',
            showFull ? (
              line.employee?.first_name && line.employee?.last_name
                ? `${line.employee.first_name} ${line.employee.last_name}`
                : ''
            ) : '',
            showFull ? (line.time_in ? formatDate(line.time_in) : '') : '',
            showFull ? (line.time_out ? formatDate(line.time_out) : '') : '',
            showFull ? formatTime(line.time_in) : '',
            showFull ? formatTime(line.time_out) : '',
            toFixed2(line.hours),
            toFixed2(line.rate),
            line.pay_type === '' ? toFixed2(line.pay) : '',
            line.pay_type !== '' ? toFixed2(line.pay) : '',
            toFixed2(line.pay),
            line.ot_type || ''
          ];
        });
      } else {
        headers = [
          'Job', 'Date In', 'Date Out', 'Time In', 'Time Out', 'Hours', 'Rate', 'Reg Pay', 'OT Pay', 'Total Pay', 'OT Type'
        ];
        dataRows = allPayLines.map(line => {
          const currKey = [
            line.jobs?.name || line.job_title || '',
            emp,
            line.time_in ? formatDate(line.time_in) : '',
            line.time_out ? formatDate(line.time_out) : '',
            formatTime(line.time_in),
            formatTime(line.time_out)
          ].join('|');
          const showFull = currKey !== prevKey;
          prevKey = currKey;
          return [
            showFull ? (line.jobs?.name || line.job_title || '') : '',
            showFull ? (line.time_in ? formatDate(line.time_in) : '') : '',
            showFull ? (line.time_out ? formatDate(line.time_out) : '') : '',
            showFull ? formatTime(line.time_in) : '',
            showFull ? formatTime(line.time_out) : '',
            toFixed2(line.hours),
            toFixed2(line.rate),
            line.pay_type === '' ? toFixed2(line.pay) : '',
            line.pay_type !== '' ? toFixed2(line.pay) : '',
            toFixed2(line.pay),
            line.ot_type || ''
          ];
        });
      }
      // Calculate totalsRow for this group
      const empTotals = allPayLines.reduce((acc, line) => {
        acc.hours += Number(line.hours || 0);
        acc.reg += line.pay_type === '' ? Number(line.pay || 0) : 0;
        acc.ot += line.pay_type !== '' ? Number(line.pay || 0) : 0;
        acc.tot += Number(line.pay || 0);
        acc.otHours += line.pay_type !== '' ? Number(line.hours || 0) : 0;
        acc.otTypes.add(line.pay_type !== '' ? line.ot_type : '');
        return acc;
      }, { hours: 0, reg: 0, ot: 0, tot: 0, otHours: 0, otTypes: new Set() });
      const totalsRow = groupBy === 'job'
        ? [`Totals ${emp}`,'','','','','', toFixed2(empTotals.hours), '', toFixed2(empTotals.reg), toFixed2(empTotals.ot), toFixed2(empTotals.tot), empTotals.otHours > 0 ? `${toFixed2(empTotals.otHours)} -${Array.from(empTotals.otTypes).join(',')}` : '']
        : [`Totals ${emp}`,'','','','', toFixed2(empTotals.hours), '', toFixed2(empTotals.reg), toFixed2(empTotals.ot), toFixed2(empTotals.tot), empTotals.otHours > 0 ? `${toFixed2(empTotals.otHours)} -${Array.from(empTotals.otTypes).join(',')}` : ''];
      const footRows = [totalsRow];
      autoTable(doc, {
        head: [headers],
        body: dataRows,
        foot: footRows,
        startY: y,
        theme: 'grid',
        headStyles: { fillColor: [255, 255, 255], fontStyle: 'normal', fontSize: 9, textColor: [0,0,0] },
        bodyStyles: { fontSize: 9, fontStyle: 'normal', textColor: [0,0,0] },
        footStyles: { fontSize: 9, fontStyle: 'normal', textColor: [0,0,0] },
        styles: { cellPadding: 1, halign: 'left' },
        didParseCell: function (data) {
          if (data.section === 'body') {
            // OT Pay (col 9/10 or 10/11 depending on grouping) in red
            const otPayCol = groupBy === 'job' ? 9 : 8;
            const otTypeCol = groupBy === 'job' ? 10 : 9;
            const totalPayCol = groupBy === 'job' ? 10 : 9;
            if (data.column.index === otPayCol || data.column.index === otTypeCol) {
              data.cell.styles.textColor = [220, 0, 0];
            }
            // Total Pay: only OT pay in red, regular pay in black
            if (data.column.index === totalPayCol) {
              if (data.row.raw && data.row.raw[otPayCol] && String(data.row.raw[otPayCol]).trim() !== '') {
                data.cell.styles.textColor = [220, 0, 0];
              } else {
                data.cell.styles.textColor = [0, 0, 0];
              }
            }
          }
        },
        didDrawPage: (data) => {
          y = data.cursor.y;
        }
      });
      y += 6;

      // Add vertical space before Grand Totals
      y += 10;

      // Totals row (bold, OT in red)
      y += 2;
      const currentY = y || 0;
      doc.setFont(undefined, 'bold');
      doc.text(totalsRow.slice(0, 6).join('  ') || '', 14, currentY);
      doc.text(totalsRow[6] || '', 110, currentY);
      doc.text(totalsRow[8] || '', 140, currentY);
      doc.setTextColor(220, 0, 0);
      doc.text(totalsRow[9] || '', 155, currentY); // OT Pay in red
      doc.setTextColor(0, 0, 0);
      doc.text(totalsRow[10] || '', 170, currentY);
      doc.text(totalsRow[11] || '', 185, currentY);
      y += 8;
    });
    // Grand totals
    let grandHours = 0, grandReg = 0, grandOT = 0, grandTot = 0;
    Object.entries(jobs).forEach(([emp, jobMap]) => {
      let allPayLines: any[] = [];
      Object.values(jobMap).forEach((rows: any[]) => {
        rows.forEach((r: any) => {
          const payLines = splitTimeCardToPayLines(r);
          allPayLines.push(...payLines);
        });
      });
      allPayLines.forEach(line => {
        grandHours += Number(line.hours || 0);
        grandReg += line.pay_type === '' ? Number(line.pay || 0) : 0;
        grandOT += line.pay_type !== '' ? Number(line.pay || 0) : 0;
        grandTot += Number(line.pay || 0);
      });
    });
    doc.setFont(undefined, 'bold');
    const finalY = y || 0;
    doc.text('Grand Totals', 14, finalY);
    doc.text(toFixed2(grandHours) || '', 110, finalY);
    doc.text(toFixed2(grandReg) || '', 140, finalY);
    doc.setTextColor(220, 0, 0);
    doc.text(toFixed2(grandOT) || '', 155, finalY);
    doc.setTextColor(0, 0, 0);
    doc.text(toFixed2(grandTot) || '', 170, finalY);
    doc.save('payroll_report.pdf');
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="p-6">
          <h2 className="text-2xl font-bold text-gray-900">Payroll Reports</h2>
          <div className="mb-4 flex gap-4 items-center">
            <label className="font-medium">Group by:</label>
            <select
              value={groupBy}
              onChange={e => setGroupBy(e.target.value as 'job' | 'server')}
              className="border rounded px-2 py-1"
            >
              <option value="job">Job</option>
              <option value="server">Employee</option>
            </select>
          </div>
          <div className="mt-6 space-y-4">
            <div className="flex gap-4 items-end">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date Range</label>
                <div className="flex gap-2 items-center">
                  <input 
                    type="date" 
                    value={dateRange.from} 
                    onChange={e => setDateRange({ ...dateRange, from: e.target.value })} 
                    className={`w-36 border rounded px-2 py-1 ${!canEdit ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                    disabled={!canEdit}
                  />
                  <span className="text-gray-500">to</span>
                  <input 
                    type="date" 
                    value={dateRange.to} 
                    onChange={e => setDateRange({ ...dateRange, to: e.target.value })} 
                    className={`w-36 border rounded px-2 py-1 ${!canEdit ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                    disabled={!canEdit}
                  />
                </div>
              </div>
              <button 
                className={`ml-4 px-4 py-2 rounded ${
                  canEdit 
                    ? 'bg-blue-600 text-white hover:bg-blue-700' 
                    : 'bg-gray-400 text-gray-600 cursor-not-allowed'
                }`} 
                onClick={runReport} 
                disabled={loading || !dateRange.from || !dateRange.to || !canEdit}
              >
                Run Report
              </button>
            </div>
            <div className="mt-8 overflow-x-auto">
              {error && <div className="text-red-600 mb-2">{error}</div>}
              {loading ? <div>Loading...</div> : report.length === 0 ? (
                <div className="text-gray-500 text-center py-12 border rounded bg-gray-50">Payroll summary will appear here after running a report.</div>
              ) : (
                <table className="min-w-full text-xs border print:text-xs print:w-full print:font-mono">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border px-2 py-1">Job</th>
                      <th className="border px-2 py-1">Employee</th>
                      <th className="border px-2 py-1">Date In</th>
                      <th className="border px-2 py-1">Date Out</th>
                      <th className="border px-2 py-1">Time In</th>
                      <th className="border px-2 py-1">Time Out</th>
                      <th className="border px-2 py-1">Hours</th>
                      <th className="border px-2 py-1">Rate</th>
                      <th className="border px-2 py-1">Reg Pay</th>
                      <th className="border px-2 py-1">OT Pay</th>
                      <th className="border px-2 py-1">Total Pay</th>
                      <th className="border px-2 py-1">OT Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupBy === 'job'
                      ? Object.entries(jobs).map(([job, empMap]) => (
                          <React.Fragment key={job}>
                            <tr className="bg-blue-50 font-bold">
                              <td className="border px-2 py-1" colSpan={12}>{job}</td>
                            </tr>
                            {Object.entries(empMap).map(([emp, rows]) => (
                              <React.Fragment key={emp}>
                                {/* Employee header row */}
                                <tr className="bg-gray-50 font-semibold">
                                  <td className="border px-2 py-1"></td>
                                  <td className="border px-2 py-1" colSpan={11}>{emp}</td>
                                </tr>
                                {rows.map((r, i) => {
                                  const payLines = splitTimeCardToPayLines(r);
                                  // Main row: always the first pay line (regular or first type)
                                  const mainLine = payLines[0];
                                  if (!mainLine) return null;
                                  // OT lines: all others
                                  const otLines = payLines.slice(1);
                                  return (
                                    <React.Fragment key={r.time_card_id + '-' + i}>
                                      <tr>
                                        <td className="border px-2 py-1">{job}</td>
                                        <td className="border px-2 py-1">{emp}</td>
                                        <td className="border px-2 py-1">{r.time_in ? formatDate(r.time_in) : ''}</td>
                                        <td className="border px-2 py-1">{r.time_out ? formatDate(r.time_out) : ''}</td>
                                        <td className="border px-2 py-1">{formatTime(r.time_in)}</td>
                                        <td className="border px-2 py-1">{formatTime(r.time_out)}</td>
                                        <td className="border px-2 py-1">{toFixed2(mainLine.hours)}</td>
                                        <td className="border px-2 py-1">{toFixed2(mainLine.rate)}</td>
                                        <td className="border px-2 py-1">{mainLine.pay_type === '' ? toFixed2(mainLine.pay) : ''}</td>
                                        <td className={`border px-2 py-1 ${mainLine.pay_type !== '' ? 'text-red-600 font-bold' : ''}`}>{mainLine.pay_type !== '' ? toFixed2(mainLine.pay) : ''}</td>
                                        <td className="border px-2 py-1">{toFixed2(mainLine.pay)}</td>
                                        <td className={`border px-2 py-1 ${mainLine.pay_type !== '' ? 'text-red-600 font-bold' : ''}`}>{mainLine.ot_type}</td>
                                      </tr>
                                      {otLines.map((line, j) => (
                                        <tr key={r.time_card_id + '-' + i + '-ot-' + j}>
                                          <td className="border px-2 py-1"></td>
                                          <td className="border px-2 py-1"></td>
                                          <td className="border px-2 py-1"></td>
                                          <td className="border px-2 py-1"></td>
                                          <td className="border px-2 py-1"></td>
                                          <td className="border px-2 py-1"></td>
                                          <td className="border px-2 py-1 text-red-600 font-bold">{toFixed2(line.hours)}</td>
                                          <td className="border px-2 py-1 text-red-600 font-bold">{toFixed2(line.rate)}</td>
                                          <td className="border px-2 py-1"></td>
                                          <td className="border px-2 py-1 text-red-600 font-bold">{toFixed2(line.pay)}</td>
                                          <td className="border px-2 py-1 text-red-600 font-bold">{toFixed2(line.pay)}</td>
                                          <td className="border px-2 py-1 text-red-600 font-bold">{line.ot_type}</td>
                                        </tr>
                                      ))}
                                    </React.Fragment>
                                  );
                                })}
                                {/* Employee subtotal */}
                                <tr className="bg-yellow-50 font-semibold">
                                  <td className="border px-2 py-1"></td>
                                  <td className="border px-2 py-1 text-right" colSpan={4}>Totals {emp}</td>
                                  <td className="border px-2 py-1">{toFixed2(calcEmployeeTotals(rows).hours)}</td>
                                  <td className="border px-2 py-1"></td>
                                  <td className="border px-2 py-1">{toFixed2(calcEmployeeTotals(rows).reg)}</td>
                                  <td className="border px-2 py-1 text-red-600 font-bold">{toFixed2(calcEmployeeTotals(rows).ot)}</td>
                                  <td className="border px-2 py-1 font-bold">{toFixed2(calcEmployeeTotals(rows).tot)}</td>
                                  <td className="border px-2 py-1"></td>
                                </tr>
                              </React.Fragment>
                            ))}
                          </React.Fragment>
                        ))
                      : Object.entries(jobs).map(([emp, jobMap]) => {
                          // Flatten all pay lines for this employee
                          let allPayLines: any[] = [];
                          let id1 = '', id2 = '';
                          Object.values(jobMap).forEach((rows: any[]) => {
                            rows.forEach((r: any) => {
                              // Get ID1/ID2 from first row with values
                              if (!id1 && r.employees?.id1) id1 = r.employees.id1;
                              if (!id2 && r.employees?.id2) id2 = r.employees.id2;
                              const payLines = splitTimeCardToPayLines(r);
                              allPayLines.push(...payLines.map(line => ({...line, employee: r.employees})));
                            });
                          });
                          // Sort allPayLines by time_in ascending (oldest first, latest at the bottom)
                          allPayLines.sort((a, b) => {
                            const aDate = a.time_in ? new Date(a.time_in).getTime() : 0;
                            const bDate = b.time_in ? new Date(b.time_in).getTime() : 0;
                            return aDate - bDate;
                          });
                          // Calculate totals for this employee
                          const totals = allPayLines.reduce((acc, line) => {
                            acc.hours += Number(line.hours || 0);
                            acc.reg += line.pay_type === '' ? Number(line.pay || 0) : 0;
                            acc.ot += line.pay_type !== '' ? Number(line.pay || 0) : 0;
                            acc.tot += Number(line.pay || 0);
                            acc.otHours += line.pay_type !== '' ? Number(line.hours || 0) : 0;
                            acc.otTypes.add(line.pay_type !== '' ? line.ot_type : '');
                            return acc;
                          }, { hours: 0, reg: 0, ot: 0, tot: 0, otHours: 0, otTypes: new Set() });
                          return (
                            <React.Fragment key={emp}>
                              {/* Employee header with name and IDs */}
                              <tr className="bg-gray-100 font-bold">
                                <td className="border px-2 py-1" colSpan={12}>
                                  {emp}
                                  {id1 && <span className="ml-6">ID1: <span className="font-mono">{id1}</span></span>}
                                  {id2 && <span className="ml-6">ID2: <span className="font-mono">{id2}</span></span>}
                                </td>
                              </tr>
                              {(() => {
                                let prevKey = '';
                                return allPayLines.map((line, i) => {
                                  const currKey = [
                                    line.jobs?.name || line.job_title || '',
                                    emp,
                                    line.time_in ? formatDate(line.time_in) : '',
                                    line.time_out ? formatDate(line.time_out) : '',
                                    formatTime(line.time_in),
                                    formatTime(line.time_out)
                                  ].join('|');
                                  const showFull = currKey !== prevKey;
                                  prevKey = currKey;
                                  return (
                                    <tr key={emp + '-payline-' + i}>
                                      <td className="border px-2 py-1">{showFull ? (line.jobs?.name || line.job_title || '') : ''}</td>
                                      <td className="border px-2 py-1">{showFull ? emp : ''}</td>
                                      <td className="border px-2 py-1">{showFull ? (line.time_in ? formatDate(line.time_in) : '') : ''}</td>
                                      <td className="border px-2 py-1">{showFull ? (line.time_out ? formatDate(line.time_out) : '') : ''}</td>
                                      <td className="border px-2 py-1">{showFull ? formatTime(line.time_in) : ''}</td>
                                      <td className="border px-2 py-1">{showFull ? formatTime(line.time_out) : ''}</td>
                                      <td className={`border px-2 py-1 ${line.pay_type !== '' ? 'text-red-600 font-bold' : ''}`}>{toFixed2(line.hours)}</td>
                                      <td className={`border px-2 py-1 ${line.pay_type !== '' ? 'text-red-600 font-bold' : ''}`}>{toFixed2(line.rate)}</td>
                                      <td className="border px-2 py-1">{line.pay_type === '' ? toFixed2(line.pay) : ''}</td>
                                      <td className={`border px-2 py-1 ${line.pay_type !== '' ? 'text-red-600 font-bold' : ''}`}>{line.pay_type !== '' ? toFixed2(line.pay) : ''}</td>
                                      <td className="border px-2 py-1">{toFixed2(line.pay)}</td>
                                      <td className={`border px-2 py-1 ${line.pay_type !== '' ? 'text-red-600 font-bold' : ''}`}>{line.ot_type}</td>
                                    </tr>
                                  );
                                });
                              })()}
                              {/* Employee totals row */}
                              <tr className="bg-green-100 font-bold">
                                <td className="border px-2 py-1 text-right" colSpan={6}>Totals {emp}</td>
                                <td className="border px-2 py-1">{toFixed2(totals.hours)}</td>
                                <td className="border px-2 py-1"></td>
                                <td className="border px-2 py-1">{toFixed2(totals.reg)}</td>
                                <td className="border px-2 py-1 text-red-600 font-bold">{toFixed2(totals.ot)}</td>
                                <td className="border px-2 py-1 font-bold">{toFixed2(totals.tot)}</td>
                                <td className="border px-2 py-1 text-red-600 font-bold">{totals.otHours > 0 ? `${toFixed2(totals.otHours)} -${[...totals.otTypes].filter(t=>t).join(',')}` : ''}</td>
                              </tr>
                            </React.Fragment>
                          );
                        })
                    }
                    {/* Grand totals */}
                    <tr className="bg-green-100 font-bold">
                      <td className="border px-2 py-1 text-right" colSpan={5}>Grand Totals</td>
                      <td className="border px-2 py-1">{toFixed2(grand.hours)}</td>
                      <td className="border px-2 py-1"></td>
                      <td className="border px-2 py-1">{toFixed2(grand.reg)}</td>
                      <td className="border px-2 py-1 text-red-600 font-bold">{toFixed2(grand.ot)}</td>
                      <td className="border px-2 py-1 font-bold">{toFixed2(grand.tot)}</td>
                      <td className="border px-2 py-1"></td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
            <div className="flex gap-2 mt-4 print:hidden">
              <button 
                className={`px-4 py-2 rounded ${
                  canEdit 
                    ? 'bg-purple-600 text-white hover:bg-purple-700' 
                    : 'bg-gray-400 text-gray-600 cursor-not-allowed'
                }`} 
                onClick={() => window.print()}
                disabled={!canEdit}
              >
                Print
              </button>
              <button
                className={`px-4 py-2 rounded ${
                  canEdit
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : 'bg-gray-400 text-gray-600 cursor-not-allowed'
                }`}
                onClick={handleExportExcel}
                disabled={!canEdit}
              >
                Export to Excel
              </button>
              <button
                className={`px-4 py-2 rounded ${
                  canEdit
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-gray-400 text-gray-600 cursor-not-allowed'
                }`}
                onClick={handleExportPDF}
                disabled={!canEdit}
              >
                Download PDF
              </button>
            </div>
            <div className="text-xs text-gray-500 mt-2">
              <b>W</b> = Weekly Overtime, <b>D</b> = Daily Overtime, <b>B</b> = Daily Double Time
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function PayrollReportsPage() {
  return (
    <ProtectedRoute>
      <PermissionPageTemplate
        moduleName="Payroll Reports"
        viewPermission="can_view_payroll_reports"
        editPermission="can_edit_payroll_reports"
        title="Payroll Reports"
        description="Generate and view payroll reports for time card data."
      >
        <PayrollReportsContent />
      </PermissionPageTemplate>
    </ProtectedRoute>
  );
} 