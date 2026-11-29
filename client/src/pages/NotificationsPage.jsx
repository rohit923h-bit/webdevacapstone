import StatusBadge from '../components/StatusBadge';
import { useSocket } from '../context/SocketContext';

export default function NotificationsPage() {
  const { notifications, unreadCount, connected, markAsRead, markAllAsRead } =
    useSocket();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-500">
            Real-time Socket.IO stream:{' '}
            <span
              className={
                connected ? 'font-semibold text-emerald-600' : 'text-slate-500'
              }
            >
              {connected ? 'Connected' : 'Connecting...'}
            </span>{' '}
            • {unreadCount} unread
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllAsRead}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No notifications yet.
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`flex items-start justify-between gap-4 rounded-xl border p-4 transition ${
                n.isRead
                  ? 'border-slate-200 bg-white'
                  : 'border-brand-200 bg-brand-50/40'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  {!n.isRead && (
                    <span className="h-2 w-2 rounded-full bg-brand-600" />
                  )}
                  <p className="text-sm font-semibold text-slate-900">
                    {n.title}
                  </p>
                  {n.status && <StatusBadge status={n.status} />}
                </div>
                <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>

              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => markAsRead(n._id)}
                  className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
