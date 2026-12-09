-- Slice 4b: let the app hear new and changed notifications live (the bell's unread badge and the
-- Notifications screen). Realtime only watches tables that are in the supabase_realtime
-- publication. Row level security still decides which rows a person receives: the notifications
-- table gives select only to the recipient, so nobody hears another person's notifications.
alter publication supabase_realtime add table public.notifications;
