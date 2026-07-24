import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { User, Link as LinkIcon, Upload, CheckCircle, XCircle, Clock, PlusCircle, ShieldCheck, ExternalLink, Zap } from 'lucide-react';

// Helper làm sạch username
const sanitizeUsername = (username) => {
  if (!username) return '';
  return username.trim().replace(/^@+/, '').toLowerCase();
};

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

  // Form Đăng Link Mới
  const [newUrl, setNewUrl] = useState('');
  const [targetCount, setTargetCount] = useState(10);
  const [rewardPoints, setRewardPoints] = useState(5);
  const [creatingLink, setCreatingLink] = useState(false);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  useEffect(() => {
    const savedUser = localStorage.getItem('crosslink_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      setUser(parsed);
      setTiktokUsername(parsed.tiktokUsername);
      fetchUserProfile(parsed.tiktokUsername);
      fetchLinks();
      fetchMyTasks(parsed.tiktokUsername);
    }
  }, []);

  // Đăng nhập / Tự tạo tài khoản mới nếu chưa tồn tại
  const handleLogin = async (e) => {
    e.preventDefault();
    if (!tiktokUsername.trim()) return;

    setLoading(true);
    const cleanUser = sanitizeUsername(tiktokUsername);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tiktokUsername: cleanUser })
      });
      const data = await response.json();

      if (data.success) {
        setUser(data.user);
        setTiktokUsername(data.user.tiktokUsername);
        localStorage.setItem('crosslink_user', JSON.stringify(data.user));
        fetchLinks();
        fetchMyTasks(data.user.tiktokUsername);
      } else {
        alert(data.error || 'Đăng nhập thất bại');
      }
    } catch (error) {
      console.error('Login error:', error);
      alert('Không thể kết nối tới máy chủ');
    }
    setLoading(false);
  };

  const fetchUserProfile = async (username) => {
    try {
      const cleanUser = sanitizeUsername(username);
      const response = await fetch(`${API_URL}/api/auth/profile/${cleanUser}`);
      const data = await response.json();
      if (response.ok) {
        setUser(data);
        localStorage.setItem('crosslink_user', JSON.stringify(data));
      }
    } catch (error) {
      console.error('Profile fetch error:', error);
    }
  };

  const fetchLinks = async () => {
    try {
      const response = await fetch(`${API_URL}/api/links`);
      const data = await response.json();
      if (Array.isArray(data)) setLinks(data);
    } catch (error) {
      console.error('Error fetching links:', error);
    }
  };

  const fetchMyTasks = async (username) => {
    const cleanUser = sanitizeUsername(username || user?.tiktokUsername);
    if (!cleanUser) return;
    try {
      const response = await fetch(`${API_URL}/api/tasks/worker/${cleanUser}`);
      const data = await response.json();
      if (Array.isArray(data)) setMyTasks(data);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    }
  };

  // Đăng Link mới cần chéo
  const handleCreateLink = async (e) => {
    e.preventDefault();
    if (!newUrl.trim() || !user) return;

    setCreatingLink(true);
    try {
      const response = await fetch(`${API_URL}/api/links`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: newUrl,
          ownerUsername: user.tiktokUsername,
          targetCount: Number(targetCount),
          rewardPoints: Number(rewardPoints)
        })
      });
      const data = await response.json();

      if (response.ok) {
        alert('Đã đăng nhiệm vụ thành công!');
        setNewUrl('');
        fetchLinks();
        fetchUserProfile(user.tiktokUsername);
      } else {
        alert(data.error || 'Tạo link thất bại');
      }
    } catch (error) {
      console.error('Create link error:', error);
      alert('Lỗi kết nối khi tạo link');
    }
    setCreatingLink(false);
  };

  // Upload bằng chứng ảnh
  const handleUploadProof = async (e) => {
    e.preventDefault();
    if (!proofImage || !selectedLink || !user) return;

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

      if (response.ok && data._id) {
        setShowUploadModal(false);
        setProofImage(null);
        setSelectedLink(null);
        fetchMyTasks(user.tiktokUsername);
        alert('🎉 Đã gửi bằng chứng thành công! Hãy chờ chủ link duyệt nhé.');
      } else {
        alert(data.error || 'Nộp bằng chứng thất bại');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Có lỗi xảy ra khi tải ảnh lên');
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
      PENDING: 'bg-yellow-100 text-yellow-800 border border-yellow-300',
      APPROVED: 'bg-green-100 text-green-800 border border-green-300',
      REJECTED: 'bg-red-100 text-red-800 border border-red-300',
      DISPUTED: 'bg-purple-100 text-purple-800 border border-purple-300'
    };
    return styles[status] || 'bg-gray-100 text-gray-800';
  };

  // MÀN HÌNH CHƯA ĐĂNG NHẬP
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-500 via-purple-600 to-indigo-700 flex flex-col items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md transform transition-all">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-r from-pink-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
              <LinkIcon className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">CrossLink TikTok</h1>
            <p className="text-gray-500 text-sm mt-2">Hệ thống chéo link & chém giá tự động 100%</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                TikTok Username
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 font-bold">@</span>
                <input
                  type="text"
                  value={tiktokUsername}
                  onChange={(e) => setTiktokUsername(e.target.value)}
                  placeholder="vuduc_tiktok"
                  className="w-full pl-9 pr-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition text-gray-800 font-medium"
                  required
                />
              </div>
              <p className="text-[11px] text-gray-400 mt-2">
                💡 Chưa có tài khoản? Nhập username mong muốn, hệ thống sẽ tự tạo tài khoản mới cho bạn!
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-pink-500 to-purple-600 text-white py-3.5 rounded-xl font-bold shadow-lg hover:opacity-95 transition transform active:scale-95 disabled:opacity-50"
            >
              {loading ? 'Đang kết nối...' : 'Đăng Nhập / Tự Động Đăng Ký'}
            </button>
          </form>

          {/* Dịch vụ Buff Quảng Cáo */}
          <div className="mt-6 pt-5 border-t border-gray-100 text-center">
            <a
              href="https://t.me/buffchemgiatiktok"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700 bg-purple-50 px-3 py-2 rounded-lg hover:bg-purple-100 transition"
            >
              <Zap className="w-4 h-4 text-amber-500" />
              <span>Cần Buff Chém Giá TikTok 1K? Inbox Telegram @buffchemgiatiktok</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  // MÀN HÌNH ĐÃ ĐĂNG NHẬP (MAIN DASHBOARD)
  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-pink-500 to-purple-600 rounded-xl flex items-center justify-center shadow">
              <LinkIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900 leading-tight">CrossLink</h1>
              <p className="text-[11px] text-gray-500">Trao đổi tương tác TikTok</p>
            </div>
          </div>

          <div className="flex items-center space-x-3 flex-wrap">
            <div className="flex items-center space-x-1.5 bg-purple-50 border border-purple-200 px-3 py-1.5 rounded-xl">
              <User className="w-4 h-4 text-purple-600" />
              <span className="text-xs text-purple-900 font-bold">@{user.tiktokUsername}</span>
            </div>

            <div className="flex items-center space-x-1.5 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span className="text-xs text-emerald-900 font-bold">{user.credits} điểm</span>
            </div>

            <div className="flex items-center space-x-1.5 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
              <ShieldCheck className="w-4 h-4 text-amber-600" />
              <span className="text-xs text-amber-900 font-bold">{user.reputationScore}% uy tín</span>
            </div>

            <button
              onClick={handleLogout}
              className="text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-xl transition"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      {/* Hero Banner Buff Chém Giá TikTok */}
      <section className="bg-gradient-to-r from-purple-700 via-indigo-700 to-purple-900 text-white py-4 px-4 shadow-inner">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-center md:text-left">
          <div className="space-y-0.5">
            <span className="bg-amber-400 text-gray-950 text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider">
              ⚡ Dịch Vụ Siêu Tốc
            </span>
            <h3 className="text-base sm:text-lg font-bold">
              Cần Buff Chém Giá TikTok về <span className="text-amber-300 underline">1K</span> hạt dẻ?
            </h3>
            <p className="text-xs text-purple-200">
              Chi phí cực ưu đãi — <b>chỉ từ một phần nhỏ so với giá gốc</b> (tùy từng sản phẩm)!
            </p>
          </div>
          <a
            href="https://t.me/buffchemgiatiktok"
            target="_blank"
            rel="noreferrer"
            className="whitespace-nowrap px-4 py-2 bg-amber-400 hover:bg-amber-300 text-gray-950 font-bold rounded-xl text-xs shadow-md transition transform hover:-translate-y-0.5 flex items-center gap-1.5"
          >
            <span>👉 Telegram: @buffchemgiatiktok</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* CỘT TRÁI: FORM ĐĂNG LINK MỚI */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-purple-600" />
              <span>Đăng nhiệm vụ mới</span>
            </h3>

            <form onSubmit={handleCreateLink} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Đường dẫn Link TikTok / Chém Giá
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://vt.tiktok.com/..."
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Số lượt cần
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={targetCount}
                    onChange={(e) => setTargetCount(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Thưởng / lượt
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={rewardPoints}
                    onChange={(e) => setRewardPoints(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={creatingLink}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-2.5 rounded-xl text-sm transition shadow disabled:opacity-50"
              >
                {creatingLink ? 'Đang tạo...' : 'Đăng Link Ngay'}
              </button>
            </form>
          </div>

          {/* Hướng dẫn ngắn */}
          <div className="bg-purple-900 text-purple-100 p-5 rounded-2xl shadow-sm text-xs space-y-2">
            <h4 className="font-bold text-amber-300 text-sm">💡 Mẹo tích điểm nhanh:</h4>
            <p>1. Mở link nhiệm vụ ➡️ Tương tác/Chém giá trên ứng dụng TikTok.</p>
            <p>2. Chụp ảnh màn hình ➡️ Bấm <b>Tải bằng chứng</b> để gửi ảnh.</p>
            <p>3. Khi chủ link duyệt, điểm thưởng sẽ lập tức cộng vào ví của bạn!</p>
          </div>
        </div>

        {/* CỘT PHẢI: DANH SÁCH BÀI CẦN CHÉO & BẰNG CHỨNG */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* SECTION: DANH SÁCH LINK CẦN CHÉO */}
          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center justify-between">
              <span>📋 Danh sách link cần chéo</span>
              <span className="text-xs font-normal text-gray-500">({links.length} nhiệm vụ)</span>
            </h2>

            {links.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-gray-400 border border-gray-200">
                Chưa có link nào. Hãy là người đầu tiên đăng nhiệm vụ!
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {links.map((link) => (
                  <div key={link._id} className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between mb-3">
                        <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg">
                          @{link.ownerUsername}
                        </span>
                        <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 rounded-full text-xs font-bold">
                          +{link.rewardPoints} điểm
                        </span>
                      </div>

                      <div className="mb-4">
                        <div className="flex justify-between text-xs text-gray-600 mb-1">
                          <span>Tiến độ</span>
                          <span className="font-bold">{link.completedCount}/{link.targetCount} hoàn thành</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2">
                          <div
                            className="bg-gradient-to-r from-pink-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(100, (link.completedCount / link.targetCount) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-gray-100">
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-purple-50 hover:bg-purple-100 text-purple-700 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5"
                      >
                        <span>1. Mở TikTok Link</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>

                      <button
                        onClick={() => {
                          setSelectedLink(link);
                          setShowUploadModal(true);
                        }}
                        className="w-full bg-gradient-to-r from-pink-500 to-purple-600 text-white py-2 rounded-xl text-xs font-bold hover:opacity-95 transition flex items-center justify-center space-x-1.5 shadow-sm"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>2. Tải bằng chứng</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* SECTION: BẰNG CHỨNG CỦA TÔI */}
          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-4">📸 Bằng chứng của tôi</h2>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              {myTasks.length === 0 ? (
                <div className="p-8 text-center text-gray-400 text-xs">
                  Bạn chưa gửi bằng chứng nào. Hãy nhận nhiệm vụ bên trên nhé!
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {myTasks.map((task) => (
                    <div key={task._id} className="p-4 flex items-center justify-between flex-wrap gap-3">
                      <div className="flex items-center space-x-3">
                        <img
                          src={task.proofImageUrl}
                          alt="Proof"
                          className="w-14 h-14 object-cover rounded-xl border border-gray-200"
                        />
                        <div>
                          <p className="font-semibold text-xs text-gray-800">
                            Chủ link: <span className="text-purple-600">@{task.linkId?.ownerUsername || 'Chưa rõ'}</span>
                          </p>
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            Nộp ngày: {new Date(task.createdAt).toLocaleDateString('vi-VN')}
                          </p>
                        </div>
                      </div>

                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusBadge(task.status)}`}>
                        {task.status === 'PENDING' && (
                          <span className="flex items-center space-x-1">
                            <Clock className="w-3 h-3" />
                            <span>Đang chờ duyệt</span>
                          </span>
                        )}
                        {task.status === 'APPROVED' && (
                          <span className="flex items-center space-x-1">
                            <CheckCircle className="w-3 h-3" />
                            <span>Đã duyệt thành công</span>
                          </span>
                        )}
                        {task.status === 'REJECTED' && (
                          <span className="flex items-center space-x-1">
                            <XCircle className="w-3 h-3" />
                            <span>Bị từ chối</span>
                          </span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

        </div>
      </main>

      {/* MODAL UPLOAD BẰNG CHỨNG */}
      {showUploadModal && selectedLink && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-gray-900">📸 Tải bằng chứng hoàn thành</h3>
            
            <div className="p-3 bg-purple-50 rounded-xl text-xs space-y-1">
              <p className="text-gray-700">Chủ nhiệm vụ: <b>@{selectedLink.ownerUsername}</b></p>
              <p className="text-emerald-700 font-bold">Thưởng: +{selectedLink.rewardPoints} điểm</p>
            </div>

            <a
              href={selectedLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-3 bg-gray-100 hover:bg-gray-200 rounded-xl text-xs text-purple-700 font-semibold transition"
            >
              <span className="truncate">🔗 Link: {selectedLink.url}</span>
              <ExternalLink className="w-4 h-4 flex-shrink-0" />
            </a>

            <form onSubmit={handleUploadProof} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">
                  Chọn ảnh chụp màn hình bằng chứng:
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setProofImage(e.target.files[0])}
                  className="w-full text-xs text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100 border border-gray-200 rounded-xl"
                  required
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowUploadModal(false);
                    setProofImage(null);
                    setSelectedLink(null);
                  }}
                  className="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-xl text-xs font-bold hover:bg-gray-200 transition"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-pink-500 to-purple-600 text-white py-2.5 rounded-xl text-xs font-bold hover:opacity-95 transition shadow disabled:opacity-50"
                >
                  {loading ? 'Đang gửi...' : 'Xác nhận nộp'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
