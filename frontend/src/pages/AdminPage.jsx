import { useState, useEffect } from 'react';
import api from '../services/api';
import Spinner from '../components/ui/Spinner';
import Badge from '../components/ui/Badge';

const AdminPage = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('stats');

  useEffect(() => {
    Promise.all([api.get('/admin/stats'), api.get('/admin/users')])
      .then(([statsRes, usersRes]) => {
        setStats(statsRes.data.data);
        setUsers(usersRes.data.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleRoleChange = async (userId, role) => {
    try {
      const res = await api.patch(`/admin/users/${userId}/role`, { role });
      setUsers((prev) => prev.map((u) => (u._id === userId ? res.data.data : u)));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update role');
    }
  };

  const handleDeactivate = async (userId) => {
    if (!window.confirm('Deactivate this user?')) return;
    try {
      await api.patch(`/admin/users/${userId}/deactivate`);
      setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, isActive: false } : u)));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to deactivate user');
    }
  };

  if (loading) return <div className="min-h-screen bg-gray-950 flex items-center justify-center"><Spinner size="lg" /></div>;

  return (
    <div className="min-h-screen bg-gray-950 px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-white text-2xl font-bold mb-6">Admin Dashboard</h1>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {['stats', 'users'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize ${
                tab === t ? 'bg-brand-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === 'stats' && stats && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Users', value: stats.totalUsers, icon: '👥' },
              { label: 'Total Videos', value: stats.totalVideos, icon: '🎬' },
              { label: 'Safe Videos', value: stats.safeVideos, icon: '✅' },
              { label: 'Flagged Videos', value: stats.flaggedVideos, icon: '🚩' },
              { label: 'Processing', value: stats.processingVideos, icon: '⚙️' },
            ].map((stat) => (
              <div key={stat.label} className="bg-gray-900 rounded-xl p-5 border border-gray-800 text-center">
                <p className="text-3xl mb-2">{stat.icon}</p>
                <p className="text-white text-2xl font-bold">{stat.value}</p>
                <p className="text-gray-400 text-xs mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'users' && (
          <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left text-gray-400 px-4 py-3 font-medium">Name</th>
                  <th className="text-left text-gray-400 px-4 py-3 font-medium">Email</th>
                  <th className="text-left text-gray-400 px-4 py-3 font-medium">Role</th>
                  <th className="text-left text-gray-400 px-4 py-3 font-medium">Status</th>
                  <th className="text-left text-gray-400 px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id} className="border-b border-gray-800 hover:bg-gray-800/50">
                    <td className="px-4 py-3 text-white">{u.name}</td>
                    <td className="px-4 py-3 text-gray-400">{u.email}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        className="bg-gray-800 border border-gray-700 text-white rounded px-2 py-1 text-xs"
                      >
                        <option value="viewer">Viewer</option>
                        <option value="editor">Editor</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <Badge label={u.isActive ? 'Active' : 'Inactive'} type={u.isActive ? 'safe' : 'failed'} />
                    </td>
                    <td className="px-4 py-3">
                      {u.isActive && (
                        <button
                          onClick={() => handleDeactivate(u._id)}
                          className="text-xs text-red-400 hover:text-red-300"
                        >
                          Deactivate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPage;
