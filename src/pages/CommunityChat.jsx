import React, { useState, useEffect, useRef } from 'react';
import { Loader2, MessageCircle, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { dropExpired, mergeMessages } from '@/lib/chatMessages';

// the screen between the header and the bottom navigation
const HEIGHT = 'h-[calc(100dvh-7.5rem-5px-env(safe-area-inset-bottom))] min-h-[360px]';

export default function CommunityChat() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, loading: authLoading, user, ensureDisplayName } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [live, setLive] = useState(false);
  const listRef = useRef(null);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;

    // expired messages are not returned: the select policy requires expires_at > now()
    const load = async () => {
      const { data, error } = await supabase
        .from('community_messages')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (cancelled) return;
      if (error) console.error('Failed to load messages:', error);
      else setMessages((prev) => mergeMessages(prev, data || []));
      setLoading(false);
    };
    load();

    const channel = supabase
      .channel('community-chat')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'community_messages' }, ({ new: message }) =>
        setMessages((prev) => mergeMessages(prev, [message]))
      )
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'community_messages' }, ({ old }) =>
        setMessages((prev) => prev.filter((m) => m.id !== old.id))
      )
      .subscribe((status) => {
        if (cancelled) return;
        setLive(status === 'SUBSCRIBED');
        if (status === 'SUBSCRIBED') load(); // whatever was written while the connection was being made, or was lost
      });

    // a phone drops the connection of a page in the background: catch up on return
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    const expiry = setInterval(() => setMessages((prev) => dropExpired(prev)), 5000);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(expiry);
      supabase.removeChannel(channel);
    };
  }, [userId]);

  // stay at the newest message
  const newestId = messages[messages.length - 1]?.id;
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [newestId]);

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!newMessage.trim()) return;
    if (!(await ensureDisplayName())) return;

    try {
      setSending(true);
      // the server fills in the writer's display name (migration 031)
      const { data, error } = await supabase
        .from('community_messages')
        .insert([{ user_id: userId, username: '', content: newMessage.trim() }])
        .select()
        .single();

      if (error) throw error;
      setMessages((prev) => mergeMessages(prev, [data]));
      setNewMessage('');
    } catch (e) {
      console.error('Failed to send message:', e);
      toast.error('ההודעה לא נשלחה. נסו שוב.');
    } finally {
      setSending(false);
    }
  };

  if (!authLoading && !isAuthenticated) {
    return (
      <div className={`${HEIGHT} flex flex-col items-center justify-center gap-4 p-4 text-center`}>
        <MessageCircle size={40} className="text-primary" aria-hidden="true" />
        <h1 className="text-xl font-bold text-foreground">צ׳אט קהילה</h1>
        <p className="text-muted-foreground">כדי לקרוא ולכתוב צריך להתחבר.</p>
        <button
          onClick={() => navigate('/login', { state: { from: location } })}
          className="min-h-11 rounded-2xl bg-primary px-6 py-3 font-medium text-white hover:bg-primary/90"
        >
          התחברות
        </button>
      </div>
    );
  }

  return (
    <div className={`${HEIGHT} flex flex-col bg-background`}>
      <div className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="text-lg font-bold text-foreground">צ׳אט קהילה</h1>
            <p className="text-sm text-muted-foreground">כל הודעה נמחקת אחרי 5 דקות</p>
          </div>
          <span role="status" className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
            <span className={`h-2.5 w-2.5 rounded-full ${live ? 'bg-primary' : 'bg-muted-foreground/50 motion-safe:animate-pulse'}`} aria-hidden="true" />
            {live ? 'בשידור חי' : 'מתחבר…'}
          </span>
        </div>
      </div>
      {/* Messages Container */}
      <div ref={listRef} role="log" aria-label="הודעות" className="flex-1 overflow-y-auto overscroll-y-contain px-4 max-w-4xl mx-auto w-full py-4">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="animate-spin text-primary" size={32} />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">אין הודעות עדיין. היה הראשון לכתוב! 💬</p>
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.user_id === user?.id ? 'justify-start' : 'justify-end'}`}
                >
                  <div className={`max-w-xs px-4 py-3 rounded-2xl ${
                    msg.user_id === user?.id
                      ? 'bg-primary text-white'
                      : 'bg-secondary text-foreground'
                  }`}>
                    {msg.user_id !== user?.id && (
                      <p className="text-xs font-semibold mb-1 opacity-75">{msg.username}</p>
                    )}
                    <p className="text-sm break-words text-right">{msg.content}</p>
                    <p className="text-xs mt-1 opacity-60">
                      {new Date(msg.created_at).toLocaleTimeString('he-IL', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Message Input */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card border-t border-border p-4"
      >
        <div className="max-w-4xl mx-auto">
          <form onSubmit={handleSendMessage} className="flex gap-3">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="כתוב הודעה..."
              aria-label="כתיבת הודעה"
              className="flex-1 px-4 py-3 border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary bg-background text-right"
            />
            <button
              type="submit"
              disabled={sending || !newMessage.trim()}
              aria-label="שליחה"
              className="px-4 py-3 bg-primary text-white rounded-2xl hover:bg-primary/90 disabled:opacity-50 transition-all flex items-center gap-2"
            >
              {sending ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <Send size={20} />
              )}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
