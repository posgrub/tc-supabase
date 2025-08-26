import React, { useState, useEffect } from 'react';
import PinPad from '@/components/restaurant/PinPad';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogDescription,
} from '@/components/ui/Dialog';
import { DateTime } from 'luxon';
import { CheckCircle } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const PunchInOutPage: React.FC = () => {
  const { restaurant } = useAuth();
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [employee, setEmployee] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [now, setNow] = useState(new Date());
  const [showJobModal, setShowJobModal] = useState(false);
  const [jobs, setJobs] = useState<any[]>([]);
  const [selectedJob, setSelectedJob] = useState<string | null>(null);
  const [jobModalError, setJobModalError] = useState<string | null>(null);
  const [showPunchModal, setShowPunchModal] = useState(false);
  const [clockedIn, setClockedIn] = useState(false);
  const [onBreak, setOnBreak] = useState(false);
  const [hours, setHours] = useState<number | null>(null);
  const [employeeName, setEmployeeName] = useState('');
  const [jobButtons, setJobButtons] = useState<(string | null)[]>(['', '', '', '', '', '']);
  const [selectedJobIndex, setSelectedJobIndex] = useState<number | null>(null);
  const [currentJobId, setCurrentJobId] = useState<number | null>(null);
  const [openTimeCard, setOpenTimeCard] = useState<any>(null);
  const [breakStatus, setBreakStatus] = useState<{ status: string; label: string; next: string | null }>({ status: 'not_on_break', label: 'Not on break', next: 'Break 1' });
  const [showCompletion, setShowCompletion] = useState(false);
  const [completionMessage, setCompletionMessage] = useState('');
  const [completionName, setCompletionName] = useState('');
  const [completionTime, setCompletionTime] = useState('');
  const [lastPunchedName, setLastPunchedName] = useState('');
  const [lastPunchedStatus, setLastPunchedStatus] = useState('');
  // Add state for manager approval
  const [showManagerApproval, setShowManagerApproval] = useState(false);
  const [managerPin, setManagerPin] = useState('');
  const [pendingPunchAction, setPendingPunchAction] = useState<'punch_in' | 'punch_out' | null>(null);
  const [pendingPunchData, setPendingPunchData] = useState<any>(null);
  const [gracePeriodReason, setGracePeriodReason] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchSettings = async () => {
      if (!restaurant?.restaurant_id) return;
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`/api/restaurant-settings/${restaurant.restaurant_id}`, {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const data = await res.json();
          setSettings(data);
        }
      } catch (err) {
        // ignore
      }
    };
    fetchSettings();
  }, [restaurant?.restaurant_id]);

  useEffect(() => {
    if (showPunchModal && pin && restaurant?.restaurant_id && clockedIn) {
      console.log('Checking for Open Time Card:', {
        pin,
        restaurant_id: restaurant?.restaurant_id,
        employee_name: employeeName,
        timestamp: new Date().toISOString()
      });
      fetch(`${API_BASE_URL}/timecards/open-card`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, restaurant_id: restaurant?.restaurant_id }),
      })
        .then(res => res.ok ? res.json() : null)
        .then(tc => {
          if (tc) {
            console.log('Found Open Time Card:', {
              time_card_id: tc.time_card_id,
              time_in: tc.time_in,
              break1_time_in: tc.break1_time_in,
              break1_time_out: tc.break1_time_out,
              break2_time_in: tc.break2_time_in,
              break2_time_out: tc.break2_time_out,
              jobs_id: tc.jobs_id,
              timestamp: new Date().toISOString()
            });
          } else {
            console.log('No Open Time Card Found:', {
              pin,
              restaurant_id: restaurant?.restaurant_id,
              timestamp: new Date().toISOString()
            });
          }
          setOpenTimeCard(tc);
          setBreakStatus(getBreakStatus(tc));
        })
        .catch(err => {
          console.error('Error Checking Open Time Card:', {
            error: err.message,
            pin,
            restaurant_id: restaurant?.restaurant_id,
            timestamp: new Date().toISOString()
          });
        });
    } else {
      setOpenTimeCard(null);
      setBreakStatus({ status: 'not_on_break', label: 'Not on break', next: 'Break 1' });
    }
  }, [showPunchModal, pin, restaurant?.restaurant_id, clockedIn]);

  const handleSubmit = async () => {
    setLoading(true);
    setMessage(null);
    setStatus(null);
    setEmployee(null);
    setJobModalError(null);
    setJobs([]);
    setSelectedJob(null);
    setShowPunchModal(false);
    setEmployeeName('');
    setJobButtons(['', '', '', '', '', '']);
    setSelectedJobIndex(null);
    setClockedIn(false);
    setOnBreak(false);
    setHours(null);
    setCurrentJobId(null);
    console.log('PIN Submit Attempt:', {
      pin,
      restaurant_id: restaurant?.restaurant_id,
      timestamp: new Date().toISOString()
    });
    try {
      const res = await fetch(`${API_BASE_URL}/timecards/by-pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, restaurant_id: restaurant?.restaurant_id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unknown error');
      console.log('PIN Submit Response:', {
        employee_id: data.employee_id,
        jobs: data.jobs,
        clocked_in: data.clocked_in,
        timestamp: new Date().toISOString()
      });
      setEmployee({ employee_id: data.employee_id });
      setJobs(data.jobs);
      const jobsArr = Array(6).fill(null);
      data.jobs.forEach((job: any, idx: number) => {
        jobsArr[idx] = job ? job.name : '';
      });
      console.log('Processed Jobs Array:', {
        jobsArr,
        selectedJobIndex: jobsArr.findIndex(j => !!j),
        timestamp: new Date().toISOString()
      });
      setJobButtons(jobsArr);
      setSelectedJobIndex(jobsArr.findIndex(j => !!j));
      setEmployeeName(`${data.first_name || ''} ${data.last_name || ''}`.trim());
      setShowPunchModal(true);
      setClockedIn(!!data.clocked_in);
      let isOnBreak = false;
      if (data.clocked_in) {
        const tcRes = await fetch(`${API_BASE_URL}/timecards/open-card`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin, restaurant_id: restaurant?.restaurant_id }),
        });
        if (tcRes.ok) {
          const tc = await tcRes.json();
          console.log('Open Time Card Check:', {
            has_break1: !!(tc.break1_time_in && !tc.break1_time_out),
            has_break2: !!(tc.break2_time_in && !tc.break2_time_out),
            current_job_id: tc.jobs_id,
            timestamp: new Date().toISOString()
          });
          if ((tc.break1_time_in && !tc.break1_time_out) || (tc.break2_time_in && !tc.break2_time_out)) {
            isOnBreak = true;
          }
          setCurrentJobId(tc.jobs_id);
        }
      }
      setOnBreak(isOnBreak);
    } catch (err: any) {
      console.error('PIN Submit Error:', {
        error: err.message,
        timestamp: new Date().toISOString()
      });
      setMessage(err.message);
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const handleJobSelect = (index: number) => {
    console.log('Job Selection Attempt:', {
      index,
      job_name: jobButtons[index],
      current_selected_index: selectedJobIndex,
      timestamp: new Date().toISOString()
    });
    if (!clockedIn && jobButtons[index]) {
      setSelectedJobIndex(index);
      console.log('Job Selected:', {
        index,
        job_name: jobButtons[index],
        timestamp: new Date().toISOString()
      });
    }
  };

  const handleClockIn = async () => {
    if (selectedJobIndex === null || !jobButtons[selectedJobIndex]) return;
    setLoading(true);
    setMessage(null);
    const timeInIso = nowTz.toISO();
    console.log('Clock In Attempt:', {
      pin,
      restaurant_id: restaurant?.restaurant_id,
      jobs_id: jobs[selectedJobIndex]?.jobs_id,
      job_name: jobButtons[selectedJobIndex],
      employee_name: employeeName,
      time_in: timeInIso,
      timestamp: new Date().toISOString()
    });
    try {
      const res = await fetch(`${API_BASE_URL}/timecards/punch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, restaurant_id: restaurant?.restaurant_id, jobs_id: jobs[selectedJobIndex]?.jobs_id, time_in: timeInIso }),
      });
      const data = await res.json();
      if (!res.ok) {
        // Check if this is a grace period approval requirement
        if (res.status === 403 && data.requiresApproval) {
          setGracePeriodReason(data.reason);
          setPendingPunchAction('punch_in');
          setPendingPunchData({ pin, restaurant_id: restaurant?.restaurant_id, jobs_id: jobs[selectedJobIndex]?.jobs_id, time_in: timeInIso });
          setShowManagerApproval(true);
          setLoading(false);
          return;
        }
        throw new Error(data.error || 'Unknown error');
      }
      console.log('Clock In Success:', {
        status: data.status,
        message: data.message,
        employee: data.employee,
        time_card: data.time_card,
        timestamp: new Date().toISOString()
      });
      setStatus(data.status);
      setMessage(data.message);
      setClockedIn(true);
      setShowPunchModal(false);
      const name = data.employee && (data.employee.first_name || data.employee.last_name)
        ? `${data.employee.first_name || ''} ${data.employee.last_name || ''}`.trim()
        : (employeeName || '');
      showCompletionScreen(
        name,
        'Clocked In',
        nowTz.toFormat('h:mm a')
      );
      setPin('');
    } catch (err: any) {
      console.error('Clock In Error:', {
        error: err.message,
        timestamp: new Date().toISOString()
      });
      setMessage(err.message);
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const handleClockOut = async () => {
    setLoading(true);
    setMessage(null);
    const timeOutIso = nowTz.toISO();
    console.log('Clock Out Attempt:', {
      pin,
      restaurant_id: restaurant?.restaurant_id,
      employee_name: employeeName,
      time_out: timeOutIso,
      timestamp: new Date().toISOString()
    });
    try {
      const res = await fetch(`${API_BASE_URL}/timecards/punch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, restaurant_id: restaurant?.restaurant_id, time_out: timeOutIso }),
      });
      const data = await res.json();
      if (!res.ok) {
        // Check if this is a grace period approval requirement
        if (res.status === 403 && data.requiresApproval) {
          setGracePeriodReason(data.reason);
          setPendingPunchAction('punch_out');
          setPendingPunchData({ pin, restaurant_id: restaurant?.restaurant_id, time_out: timeOutIso });
          setShowManagerApproval(true);
          setLoading(false);
          return;
        }
        throw new Error(data.error || 'Unknown error');
      }
      console.log('Clock Out Success:', {
        status: data.status,
        message: data.message,
        employee: data.employee,
        timestamp: new Date().toISOString()
      });
      setStatus(data.status);
      setMessage(data.message);
      setClockedIn(false);
      setShowPunchModal(false);
      const name = data.employee && (data.employee.first_name || data.employee.last_name)
        ? `${data.employee.first_name || ''} ${data.employee.last_name || ''}`.trim()
        : (employeeName || '');
      showCompletionScreen(
        name,
        'Clocked Out',
        nowTz.toFormat('h:mm a')
      );
      setPin('');
    } catch (err: any) {
      console.error('Clock Out Error:', {
        error: err.message,
        timestamp: new Date().toISOString()
      });
      setMessage(err.message);
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const handleOnBreak = async () => {
    setLoading(true);
    setMessage(null);
    console.log('Start Break Attempt:', {
      pin,
      restaurant_id: restaurant?.restaurant_id,
      employee_name: employeeName,
      timestamp: new Date().toISOString()
    });
    try {
      const res = await fetch(`${API_BASE_URL}/timecards/break`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, restaurant_id: restaurant?.restaurant_id, action: 'on' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to start break');
      console.log('Start Break Success:', {
        status: data.status,
        message: data.message,
        employee: data.employee,
        timestamp: new Date().toISOString()
      });
      setOnBreak(true);
      setMessage('Break started.');
      setShowPunchModal(false);
      const name = data.employee && (data.employee.first_name || data.employee.last_name)
        ? `${data.employee.first_name || ''} ${data.employee.last_name || ''}`.trim()
        : (employeeName || '');
      showCompletionScreen(
        name,
        'On Break',
        nowTz.toFormat('h:mm a')
      );
      setPin('');
    } catch (err: any) {
      console.error('Start Break Error:', {
        error: err.message,
        timestamp: new Date().toISOString()
      });
      setMessage(err.message);
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const handleOffBreak = async () => {
    setLoading(true);
    setMessage(null);
    console.log('End Break Attempt:', {
      pin,
      restaurant_id: restaurant?.restaurant_id,
      employee_name: employeeName,
      timestamp: new Date().toISOString()
    });
    try {
      const res = await fetch(`${API_BASE_URL}/timecards/break`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, restaurant_id: restaurant?.restaurant_id, action: 'off' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to end break');
      console.log('End Break Success:', {
        status: data.status,
        message: data.message,
        employee: data.employee,
        timestamp: new Date().toISOString()
      });
      setOnBreak(false);
      setMessage('Break ended.');
      setShowPunchModal(false);
      const name = data.employee && (data.employee.first_name || data.employee.last_name)
        ? `${data.employee.first_name || ''} ${data.employee.last_name || ''}`.trim()
        : (employeeName || '');
      showCompletionScreen(
        name,
        'Break Ended',
        nowTz.toFormat('h:mm a')
      );
      setPin('');
    } catch (err: any) {
      console.error('End Break Error:', {
        error: err.message,
        timestamp: new Date().toISOString()
      });
      setMessage(err.message);
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const handleHours = () => setHours(0);

  const handleManagerApproval = async () => {
    if (!managerPin || !pendingPunchAction || !pendingPunchData) return;
    
    setLoading(true);
    setMessage(null);
    
    try {
      // Call the manager approval endpoint
      const res = await fetch(`${API_BASE_URL}/timecards/manager-approval`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeePin: pendingPunchData.pin,
          managerPin,
          restaurant_id: pendingPunchData.restaurant_id,
          action: pendingPunchAction,
          ...pendingPunchData
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Manager approval failed');

      // If manager approval is successful, proceed with the original punch
      if (pendingPunchAction === 'punch_in') {
        await handleClockInWithApproval();
      } else if (pendingPunchAction === 'punch_out') {
        await handleClockOutWithApproval();
      }

      // Reset manager approval state
      setShowManagerApproval(false);
      setManagerPin('');
      setPendingPunchAction(null);
      setPendingPunchData(null);
      setGracePeriodReason('');

    } catch (err: any) {
      console.error('Manager Approval Error:', err);
      setMessage(err.message);
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const handleClockInWithApproval = async () => {
    if (!pendingPunchData) return;
    
    try {
      const res = await fetch(`${API_BASE_URL}/timecards/punch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ...pendingPunchData, 
          managerApproved: true 
        }),
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Clock in failed after approval');
      
      setStatus(data.status);
      setMessage(data.message);
      setClockedIn(true);
      setShowPunchModal(false);
      const name = data.employee && (data.employee.first_name || data.employee.last_name)
        ? `${data.employee.first_name || ''} ${data.employee.last_name || ''}`.trim()
        : (employeeName || '');
      showCompletionScreen(
        name,
        'Clocked In (Manager Approved)',
        nowTz.toFormat('h:mm a')
      );
      setPin('');
    } catch (err: any) {
      console.error('Clock In with Approval Error:', err);
      setMessage(err.message);
      setStatus('error');
    }
  };

  const handleClockOutWithApproval = async () => {
    if (!pendingPunchData) return;
    
    try {
      const res = await fetch(`${API_BASE_URL}/timecards/punch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ...pendingPunchData, 
          managerApproved: true 
        }),
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Clock out failed after approval');
      
      setStatus(data.status);
      setMessage(data.message);
      setClockedIn(false);
      setShowPunchModal(false);
      const name = data.employee && (data.employee.first_name || data.employee.last_name)
        ? `${data.employee.first_name || ''} ${data.employee.last_name || ''}`.trim()
        : (employeeName || '');
      showCompletionScreen(
        name,
        'Clocked Out (Manager Approved)',
        nowTz.toFormat('h:mm a')
      );
      setPin('');
    } catch (err: any) {
      console.error('Clock Out with Approval Error:', err);
      setMessage(err.message);
      setStatus('error');
    }
  };

  const timeZone = settings?.time_zone ? settings.time_zone.replace('_', '/') : 'UTC';
  const nowTz = DateTime.now().setZone(timeZone);

  // Helper to determine current break state
  function getBreakStatus(tc: any) {
    if (!tc) return { status: 'not_on_break', label: 'Not on break', next: 'Break 1' };
    if (tc.break1_time_in && !tc.break1_time_out) return { status: 'on_break1', label: 'On Break 1', next: 'End Break 1' };
    if (tc.break1_time_in && tc.break1_time_out && tc.break2_time_in && !tc.break2_time_out) return { status: 'on_break2', label: 'On Break 2', next: 'End Break 2' };
    if (tc.break1_time_in && tc.break1_time_out && !tc.break2_time_in) return { status: 'ready_break2', label: 'Break 1 complete', next: 'Start Break 2' };
    if (tc.break1_time_in && tc.break1_time_out && tc.break2_time_in && tc.break2_time_out) return { status: 'all_breaks_taken', label: 'All breaks taken', next: null };
    if (!tc.break1_time_in) return { status: 'ready_break1', label: 'No breaks taken', next: 'Start Break 1' };
    return { status: 'not_on_break', label: 'Not on break', next: 'Break 1' };
  }

  // Helper to show completion screen
  const showCompletionScreen = (name: string, message: string, punchTime?: string) => {
    setCompletionName(name);
    setCompletionMessage(message);
    setCompletionTime(punchTime || DateTime.now().toFormat('h:mm a'));
    setShowCompletion(true);
    setLastPunchedName(name);
    setLastPunchedStatus(message);
    setTimeout(() => {
      setShowCompletion(false);
      setPin('');
    }, 2500);
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Completion screen overlay */}
      {showCompletion && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white bg-opacity-95">
          <div className="w-full flex justify-between items-center px-6 pt-4 pb-2 border-b">
            <span></span>
            <span className="font-semibold text-lg">{completionName}</span>
            <span></span>
          </div>
          <div className="flex flex-col items-center justify-center flex-1 py-12">
            <div className="text-5xl font-bold mb-4">{completionTime}</div>
            <CheckCircle size={80} className="text-gray-700 mb-4" />
            <div className="text-2xl font-semibold text-gray-700">{completionMessage}</div>
          </div>
        </div>
      )}
      {/* Left side: Restaurant info and clock */}
      <div className="flex-1 flex flex-col items-center justify-center bg-white">
        <div className="mb-8 text-center">
          <div className="font-bold text-xl mb-1">{restaurant?.restaurant_name || 'Restaurant Name'}</div>
          {settings && (
            <div className="text-gray-500 text-sm">
              {settings.address && <div>{settings.address}</div>}
              {(settings.city || settings.state) && (
                <div>{settings.city}{settings.city && settings.state ? ', ' : ''}{settings.state}</div>
              )}
            </div>
          )}
        </div>
        <div className="text-6xl font-bold mb-2">{nowTz.toFormat('HH:mm')}</div>
        <div className="text-lg text-gray-600">{nowTz.toFormat('cccc, LLLL d')}</div>
      </div>
      {/* Right side: PinPad and form */}
      <div className="flex-1 flex items-center justify-center">
        <Card>
          <div className="w-full max-w-md p-8">
            {lastPunchedName && (
              <div className="mb-4 text-center text-xl font-semibold text-blue-700">
                Last Action: {lastPunchedName}
              </div>
            )}
            <h2 className="text-2xl font-bold mb-6 text-center">Punch In / Out</h2>
            <PinPad
              value={pin}
              onChange={setPin}
              onSubmit={handleSubmit}
              disabled={loading}
              onClear={() => {
                setPin('');
                setLastPunchedName('');
                setLastPunchedStatus('');
              }}
            />
            {message && (
              <div className={`mt-6 text-center text-lg font-semibold ${status === 'error' ? 'text-red-600' : 'text-green-700'}`}>{message}</div>
            )}
            {employee && !showPunchModal && (
              <div className="mt-4 text-center text-gray-700">
                <div>Employee: <span className="font-bold">{lastPunchedName}</span></div>
                <div>Status: <span className="font-bold capitalize">{lastPunchedStatus}</span></div>
              </div>
            )}
          </div>
        </Card>
      </div>
      {/* Punch modal */}
      <Dialog open={showPunchModal} onOpenChange={setShowPunchModal}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Select Job</DialogTitle>
            <DialogDescription>
              {employeeName} - {clockedIn ? 'Clock Out' : 'Clock In'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            {jobButtons.map((job, index) => {
              const isCurrentJob = currentJobId === jobs[index]?.jobs_id;
              const isJobAvailable = !!job;
              let buttonClass = '';
              let disabled = false;
              if (clockedIn) {
                if (isCurrentJob) {
                  buttonClass = 'bg-green-500 text-white hover:bg-green-600';
                  disabled = false;
                } else {
                  buttonClass = 'bg-gray-200 text-gray-500 opacity-60 cursor-not-allowed';
                  disabled = true;
                }
              } else {
                if (selectedJobIndex === index && isJobAvailable) {
                  buttonClass = 'bg-blue-500 text-white hover:bg-blue-600';
                } else if (isJobAvailable) {
                  buttonClass = 'bg-gray-200 hover:bg-gray-300 text-gray-800';
                } else {
                  buttonClass = 'bg-gray-100 text-gray-400 opacity-50 cursor-not-allowed';
                  disabled = true;
                }
              }
              return (
                <button
                  key={index}
                  onClick={() => handleJobSelect(index)}
                  className={`p-4 text-lg font-medium rounded-lg transition-colors ${buttonClass}`}
                  disabled={disabled}
                >
                  {job || 'No Job'}
                </button>
              );
            })}
          </div>
          {/* Break status summary */}
          {clockedIn && (
            <div className="mb-2 text-center text-base font-semibold">
              {breakStatus.label}
              {breakStatus.next && breakStatus.status.startsWith('ready') && (
                <span className="ml-2 text-sm text-gray-500">(Next: {breakStatus.next})</span>
              )}
            </div>
          )}
          <div className="flex flex-col gap-4 w-full">
            <div className="flex gap-4 w-full">
              <button
                className={`flex-1 px-6 py-4 rounded-lg text-lg font-semibold shadow-md select-none active:scale-95 ${
                  clockedIn && breakStatus.status.startsWith('ready') && !onBreak
                    ? 'bg-yellow-500 text-white' : 'bg-gray-200 text-gray-500'
                }`}
                onClick={handleOnBreak}
                disabled={!clockedIn || onBreak || !breakStatus.status.startsWith('ready') || loading}
                style={{ minHeight: 56, minWidth: 56, margin: 8, touchAction: 'manipulation', userSelect: 'none' }}
              >
                {breakStatus.next ? `Start ${breakStatus.next}` : 'Start Break'}
              </button>
              <button
                className={`flex-1 px-6 py-4 rounded-lg text-lg font-semibold shadow-md select-none active:scale-95 ${
                  clockedIn && onBreak ? 'bg-green-700 text-white' : 'bg-gray-200 text-gray-500'
                }`}
                onClick={handleOffBreak}
                disabled={!clockedIn || !onBreak || loading}
                style={{ minHeight: 56, minWidth: 56, margin: 8, touchAction: 'manipulation', userSelect: 'none' }}
              >
                End Break
              </button>
            </div>
            <div className="flex gap-4 w-full">
              <button
                className={`flex-1 px-6 py-4 rounded-lg text-lg font-semibold shadow-md select-none active:scale-95 
                  ${!clockedIn && selectedJobIndex !== null && jobButtons[selectedJobIndex] ? 
                    'bg-green-600 text-white' : 
                    'bg-gray-200 text-gray-500'}`}
                onClick={handleClockIn}
                disabled={clockedIn || selectedJobIndex === null || !jobButtons[selectedJobIndex] || loading}
                style={{ minHeight: 56, minWidth: 56, margin: 8, touchAction: 'manipulation', userSelect: 'none' }}
              >
                Clock In
              </button>
              <button
                className={`flex-1 px-6 py-4 rounded-lg text-lg font-semibold shadow-md select-none active:scale-95 
                  ${clockedIn ? 'bg-red-600 text-white' : 'bg-gray-200 text-gray-500'}`}
                onClick={handleClockOut}
                disabled={!clockedIn || loading}
                style={{ minHeight: 56, minWidth: 56, margin: 8, touchAction: 'manipulation', userSelect: 'none' }}
              >
                Clock Out
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Manager Approval Modal */}
      <Dialog open={showManagerApproval} onOpenChange={setShowManagerApproval}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Manager Approval Required</DialogTitle>
            <DialogDescription>
              This punch requires manager approval due to grace period rules.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <p className="text-sm text-yellow-800">
                <strong>Reason:</strong> {gracePeriodReason}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Manager PIN
              </label>
              <input
                type="password"
                value={managerPin}
                onChange={(e) => setManagerPin(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter manager PIN"
                maxLength={4}
              />
            </div>
          </div>
          <DialogFooter>
            <button
              onClick={() => {
                setShowManagerApproval(false);
                setManagerPin('');
                setPendingPunchAction(null);
                setPendingPunchData(null);
                setGracePeriodReason('');
              }}
              className="px-4 py-2 text-gray-600 hover:text-gray-800"
            >
              Cancel
            </button>
            <button
              onClick={handleManagerApproval}
              disabled={!managerPin || managerPin.length < 4 || loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              {loading ? 'Approving...' : 'Approve'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PunchInOutPage;