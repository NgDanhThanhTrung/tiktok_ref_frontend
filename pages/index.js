import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { User, Link as LinkIcon, Upload, CheckCircle, XCircle, Clock } from 'lucide-react';

export default function Home() {
  const router = useRouter();
  const [tiktokUsername, setTiktokUsername] = useState('');
  const [user, setUser] = useState(null);
  const [links, setLinks] = useState([]);
  const [myTasks, setMyTasks] = useState([]);
  const [selectedLink, setSelectedLink] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [proofImage, setProofImage] = useState(null);
  const [loading, setLoading] = useState(false);

  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  useEffect(() => {
    // Check if user is logged in
    const savedUser = localStorage.getItem('crosslink_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
      setTiktokUsername(JSON.parse(savedUser).tiktokUsername);
      fetchLinks();
      fetchMyTasks();
    }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tiktokUsername })
      });
      const data = await response.json();
      
      if (data.success) {
        setUser(data.user);
        localStorage.setItem('crosslink_user', JSON.stringify(data.user));
        fetchLinks();
        fetchMyTasks();
      }
    } catch (error) {
      console.error('Login error:', error);
    }
    setLoading(false);
  };

  const fetchLinks = async () => {
    try {
      const response = await fetch(`${API_URL}/api/links`);
      const data = await response.json();
      setLinks(data);
    } catch (error) {
      console.error('Error fetching links:', error);
    }
  };

  const fetchMyTasks = async () => {
    if (!user) return;
    try {
      const response = await fetch(`${API_URL}/api/tasks/worker/${user.tiktokUsername}`);
      const data = await response.json();
      setMyTasks(data);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    }
  };

  const handleUploadProof = async (e) => {
    e.preventDefault();
    if (!proofImage || !selectedLink) return;

    setLoading(true);
    const formData = new FormData();
    formData.append('proofImage', proofImage);
    formData.append('linkId', selectedLink._id);
    formData.append('workerUsername', user.tiktokUsername);

    try {
      const response = await fetch(`${API_URL}/api/tasks`, {
        method: 'POST',
        body: formData
      });
      const data = await response.json();
      
      if (data._id) {
        setShowUploadModal(false);
        setProofImage(null);
        setSelectedLink(null);
        fetchMyTasks();
        alert('Đã tải bằng chứng lên thành công!');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Có lỗi xảy ra khi tải lên');
    }
    setLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('crosslink_user');
    setUser(null);
    setTiktokUsername('');
    setLinks([]);
    setMyTasks([]);
  };

  const getStatusBadge = (status) => {
    const styles = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      APPROVED: 'bg-green-100 text-green-800',
      REJECTED: 'bg-red-100 text-red-800',
      DISPUTED: 'bg-purple-100 text-purple-800'
    };
    return styles[status] || 'bg-gray-100 text-gray-800';
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-500 via-purple-500 to-indigo-500 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <LinkIcon className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800">CrossLink</h1>
            <p className="text-gray-600 mt-2">Hệ thống chéo link tương tác mạng xã hội</p>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                TikTok Username
              </label>
              <input
                type="text"
                value={tiktokUsername}
                onChange={(e) => setTiktokUsername(e.target.value)}
                placeholder="username"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-pink-500 to-purple-500 text-white py-3 rounded-lg font-semibold hover:opacity-90 transition disabled:opacity-50"
            >
              {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center">
              <LinkIcon className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-gray-800">CrossLink</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-purple-100 px-4 py-2 rounded-full">
              <User className="w-4 h-4 text-purple-600" />
              <span className="text-purple-700 font-medium">@{user.tiktokUsername}</span>
            </div>
            <div className="flex items-center space-x-2 bg-green-100 px-4 py-2 rounded-full">
              <CheckCircle className="w-4 h-4 text-green-600" />
              <span className="text-green-700 font-medium">{user.credits} điểm</span>
            </div>
            <button
              onClick={handleLogout}
              className="text-gray-600 hover:text-gray-800"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Available Links */}
        <section className="mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">📋 Danh sách link cần chéo</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {links.map((link) => (
              <div key={link._id} className="bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <p className="text-sm text-gray-600 mb-1">Chủ link: @{link.ownerUsername}</p>
                    <p className="text-lg font-semibold text-gray-800 mb-2">
                      {link.completedCount}/{link.targetCount} hoàn thành
                    </p>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-pink-500 to-purple-500 h-2 rounded-full"
                        style={{ width: `${(link.completedCount / link.targetCount) * 100}%` }}
                      />
                    </div>
                  </div>
                  <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
                    +{link.rewardPoints} điểm
                  </span>
                </div>
                
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full bg-gradient-to-r from-pink-500 to-purple-500 text-white text-center py-3 rounded-lg font-semibold hover:opacity-90 transition mb-3"
                >
                  Mở TikTok Link
                </a>
                
                <button
                  onClick={() => {
                    setSelectedLink(link);
                    setShowUploadModal(true);
                  }}
                  className="w-full bg-gray-100 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-200 transition flex items-center justify-center space-x-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>Tải bằng chứng</span>
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* My Tasks */}
        <section>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">📸 Bằng chứng của tôi</h2>
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            {myTasks.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                Chưa có bằng chứng nào
              </div>
            ) : (
              <div className="divide-y">
                {myTasks.map((task) => (
                  <div key={task._id} className="p-4 flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <img
                        src={task.proofImageUrl}
                        alt="Proof"
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                      <div>
                        <p className="font-medium text-gray-800">
                          Link: @{task.linkId?.ownerUsername || 'Unknown'}
                        </p>
                        <p className="text-sm text-gray-500">
                          {new Date(task.createdAt).toLocaleDateString('vi-VN')}
                        </p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadge(task.status)}`}>
                      {task.status === 'PENDING' && (
                        <span className="flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>Chờ duyệt</span>
                        </span>
                      )}
                      {task.status === 'APPROVED' && (
                        <span className="flex items-center space-x-1">
                          <CheckCircle className="w-3 h-3" />
                          <span>Đã duyệt</span>
                        </span>
                      )}
                      {task.status === 'REJECTED' && (
                        <span className="flex items-center space-x-1">
                          <XCircle className="w-3 h-3" />
                          <span>Bị từ chối</span>
                        </span>
                      )}
                      {task.status === 'DISPUTED' && (
                        <span>Đang tranh chấp</span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Upload Modal */}
      {showUploadModal && selectedLink && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Tải bằng chứng</h3>
            <p className="text-gray-600 mb-4">
              Link: @{selectedLink.ownerUsername} (+{selectedLink.rewardPoints} điểm)
            </p>
            
            <form onSubmit={handleUploadProof} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ảnh màn hình bằng chứng
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setProofImage(e.target.files[0])}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                  required
                />
              </div>
              
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowUploadModal(false);
                    setProofImage(null);
                    setSelectedLink(null);
                  }}
                  className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-200 transition"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-pink-500 to-purple-500 text-white py-3 rounded-lg font-semibold hover:opacity-90 transition disabled:opacity-50"
                >
                  {loading ? 'Đang tải...' : 'Tải lên'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
