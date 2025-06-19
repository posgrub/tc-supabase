-- Check if time_card_logs table exists
SELECT 'time_card_logs table exists' as status, COUNT(*) as count FROM information_schema.tables WHERE table_name = 'time_card_logs';

-- Check if logging functions exist
SELECT 'logging functions exist' as status, COUNT(*) as count FROM information_schema.routines WHERE routine_schema = 'public' AND routine_name LIKE 'log_%';

-- Check time_card_logs structure
SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'time_card_logs' ORDER BY ordinal_position;

-- Check if there are any existing logs
SELECT 'existing logs' as status, COUNT(*) as count FROM time_card_logs; 