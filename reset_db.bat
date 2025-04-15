@echo off
set PGPASSWORD=Mojo&&75
"C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -c "DROP DATABASE IF EXISTS tcdb1;"
"C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -c "CREATE DATABASE tcdb1;"
"C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -d tcdb1 -f "E:\Users\Documents\CusorAi_Projects\tcdb1\InitailData\schema.sql" 