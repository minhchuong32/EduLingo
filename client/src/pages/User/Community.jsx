import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  ThumbsUp, 
  MessageSquare, 
  Image as ImageIcon, 
  Tag as TagIcon, 
  Smile, 
  Award,
  ShieldAlert,
  ChevronRight,
  Loader2,
  Trash2
} from 'lucide-react';
import { authService } from '../../services/auth.service';
import { communityService } from '../../services/community.service';

const Community = () => {
  const location = useLocation();
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
  const postRefs = useRef({});
  const commentRefs = useRef({});
  const [user, setUser] = useState(null);
  const [composerTitle, setComposerTitle] = useState('');
  const [composerText, setComposerText] = useState('');
  const [composerCategory, setComposerCategory] = useState('Discussion');
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [postCommentsState, setPostCommentsState] = useState({});
  const [highlightedPostId, setHighlightedPostId] = useState(null);
  const [highlightedCommentId, setHighlightedCommentId] = useState(null);
  const [topContributors, setTopContributors] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [registeringEventId, setRegisteringEventId] = useState(null);
  const [events, setEvents] = useState([]);
  const [isEditingEvent, setIsEditingEvent] = useState(false);
  const [editEventForm, setEditEventForm] = useState({
    title: '',
    month: '',
    day: '',
    time: '',
    location: '',
    duration: '',
    organizer: '',
    description: '',
    zoomLink: '',
  });

  useEffect(() => {
    Promise.resolve().then(() => {
      if (selectedEvent) {
        setEditEventForm({
        title: selectedEvent.title || '',
        month: selectedEvent.month || '',
        day: selectedEvent.day || '',
        time: selectedEvent.time || '',
        location: selectedEvent.location || '',
        duration: selectedEvent.duration || '',
        organizer: selectedEvent.organizer || '',
        description: selectedEvent.description || '',
        zoomLink: selectedEvent.zoomLink || '',
      });
      } else {
        setIsEditingEvent(false);
      }
    });
  }, [selectedEvent]);

  const getAvatarUrl = (avatar) => {
    if (!avatar || avatar === 'default-avatar.png') {
      return "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23ffffff' style='background:%23045e3f;padding:4px;width:100%;height:100%;'><path fill-rule='evenodd' d='M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z' clip-rule='evenodd' /></svg>";
    }
    return avatar;
  };

  const getCategoryStyle = (category) => {
    switch (category) {
      case 'Question':
        return 'bg-purple-50 text-purple-600 border-purple-100';
      case 'Study Group':
        return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'Success Story':
        return 'bg-blue-50 text-blue-600 border-blue-100';
      default: // Discussion
        return 'bg-orange-50 text-orange-600 border-orange-100';
    }
  };

  const formatTimeAgo = (dateString) => {
    if (!dateString) return 'Vừa xong';
    const now = new Date();
    const date = new Date(dateString);
    const secondsAgo = Math.floor((now - date) / 1000);

    if (secondsAgo < 60) return 'Vừa xong';
    
    const minutesAgo = Math.floor(secondsAgo / 60);
    if (minutesAgo < 60) return `${minutesAgo} phút trước`;

    const hoursAgo = Math.floor(minutesAgo / 60);
    if (hoursAgo < 24) return `${hoursAgo} giờ trước`;

    const daysAgo = Math.floor(hoursAgo / 24);
    if (daysAgo === 1) return 'Hôm qua';
    if (daysAgo < 30) return `${daysAgo} ngày trước`;

    return date.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  useEffect(() => {
    const fetchProfile = async () => {
      const isLoggedIn = localStorage.getItem('isLoggedIn');
      const role = localStorage.getItem('role');
      if (isLoggedIn === 'true' && role) {
        try {
          const res = await authService.getProfile(role);
          if (res && res.data) {
            setUser(res.data);
          }
        } catch (error) {
          console.error("Failed to fetch user profile for community", error);
        }
      }
    };
    fetchProfile();
  }, []);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const data = await communityService.getPosts();
      setPosts(data);
    } catch (error) {
      console.error("Failed to fetch posts:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTopContributors = async () => {
    try {
      const data = await communityService.getTopContributors();
      setTopContributors(data);
    } catch (error) {
      console.error("Failed to fetch top contributors:", error);
    }
  };

  const handleRegisterEvent = async (event) => {
    if (!isLoggedIn) {
      alert("Vui lòng đăng nhập để đăng ký tham gia sự kiện!");
      return;
    }

    try {
      setRegisteringEventId(event._id || event.id);
      await communityService.registerEvent(event);
      alert(`Đăng ký thành công! Link Zoom và thông tin chi tiết của sự kiện "${event.title}" đã được gửi tới email của bạn.`);
      setSelectedEvent(null);
    } catch (error) {
      console.error("Failed to register event:", error);
      alert(error.message || "Không thể đăng ký sự kiện. Vui lòng thử lại sau.");
    } finally {
      setRegisteringEventId(null);
    }
  };

  const fetchEvents = async () => {
    try {
      const data = await communityService.getEvents();
      setEvents(data);
    } catch (error) {
      console.error("Failed to fetch events:", error);
    }
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    try {
      const updatedData = await communityService.updateEvent(selectedEvent._id || selectedEvent.id, editEventForm);
      setEvents(prev => prev.map(ev => (ev._id === updatedData._id || ev.id === updatedData._id) ? updatedData : ev));
      setSelectedEvent(updatedData);
      setIsEditingEvent(false);
      alert("Cập nhật sự kiện thành công!");
    } catch (error) {
      console.error("Failed to update event:", error);
      alert(error.message || "Không thể cập nhật sự kiện. Vui lòng thử lại.");
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchPosts();
      fetchTopContributors();
      fetchEvents();
    });
  }, []);

  const handleLike = async (postId) => {
    if (!isLoggedIn) {
      alert("Vui lòng đăng nhập để thích bài viết.");
      return;
    }
    
    // Optimistic UI Update
    setPosts(prevPosts => prevPosts.map(post => {
      if (post.id === postId) {
        return {
          ...post,
          likes: post.liked ? post.likes - 1 : post.likes + 1,
          liked: !post.liked
        };
      }
      return post;
    }));

    try {
      const res = await communityService.toggleLikePost(postId);
      setPosts(prevPosts => prevPosts.map(post => {
        if (post.id === postId) {
          return {
            ...post,
            likes: res.likes,
            liked: res.liked
          };
        }
        return post;
      }));
    } catch (error) {
      console.error("Failed to toggle like:", error);
      // Rollback
      setPosts(prevPosts => prevPosts.map(post => {
        if (post.id === postId) {
          return {
            ...post,
            likes: post.liked ? post.likes - 1 : post.likes + 1,
            liked: !post.liked
          };
        }
        return post;
      }));
    }
  };

  const handlePostSubmit = async (e) => {
    e.preventDefault();
    if (!composerTitle.trim() || !composerText.trim()) return;

    try {
      const newPost = await communityService.createPost({
        title: composerTitle,
        content: composerText,
        category: composerCategory
      });

      setPosts(prevPosts => [newPost, ...prevPosts]);
      setComposerTitle('');
      setComposerText('');
      setComposerCategory('Discussion');
      fetchTopContributors();
    } catch (error) {
      console.error("Failed to submit post:", error);
      alert(error.message || "Không thể đăng bài viết");
    }
  };

  const openComments = async (postId) => {
    const currentState = postCommentsState[postId] || { open: false, comments: [], loading: false, text: '' };
    if (currentState.open && currentState.comments?.length) {
      return currentState.comments;
    }

    setPostCommentsState(prev => ({
      ...prev,
      [postId]: { ...(prev[postId] || { comments: [], text: '' }), open: true, loading: true }
    }));

    try {
      const res = await communityService.getComments(postId);
      setPostCommentsState(prev => ({
        ...prev,
        [postId]: { ...prev[postId], comments: res, loading: false }
      }));
      return res;
    } catch (error) {
      console.error("Failed to load comments:", error);
      setPostCommentsState(prev => ({
        ...prev,
        [postId]: { ...prev[postId], loading: false }
      }));
      return [];
    }
  };

  const toggleComments = async (postId) => {
    const currentState = postCommentsState[postId] || { open: false, comments: [], loading: false, text: '' };
    if (currentState.open) {
      setPostCommentsState(prev => ({
        ...prev,
        [postId]: { ...prev[postId], open: false }
      }));
    } else {
      await openComments(postId);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const targetPostId = params.get('postId');
    const targetCommentId = params.get('commentId');

    if (!targetPostId || loading || posts.length === 0) return;

    const targetPost = posts.find(post => String(post.id) === targetPostId);
    if (!targetPost) return;

    let cancelled = false;
    let clearHighlightTimer;

    const focusDeepLinkedComment = async () => {
      setHighlightedPostId(targetPostId);
      if (targetCommentId) {
        setHighlightedCommentId(targetCommentId);
      }

      await openComments(targetPostId);
      if (cancelled) return;

      requestAnimationFrame(() => {
        const targetElement = targetCommentId
          ? commentRefs.current[targetCommentId]
          : postRefs.current[targetPostId];

        (targetElement || postRefs.current[targetPostId])?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      });

      clearHighlightTimer = window.setTimeout(() => {
        setHighlightedPostId(null);
        setHighlightedCommentId(null);
      }, 4500);
    };

    focusDeepLinkedComment();

    return () => {
      cancelled = true;
      if (clearHighlightTimer) {
        window.clearTimeout(clearHighlightTimer);
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search, loading, posts]);

  const handleCommentTextChange = (postId, text) => {
    setPostCommentsState(prev => ({
      ...prev,
      [postId]: {
        ...(prev[postId] || { comments: [], loading: false, open: true, text: '' }),
        text: text
      }
    }));
  };

  const handleCommentSubmit = async (e, postId) => {
    e.preventDefault();
    const commentText = postCommentsState[postId]?.text || '';
    if (!commentText.trim()) return;

    try {
      const newComment = await communityService.createComment(postId, { content: commentText });
      
      setPostCommentsState(prev => ({
        ...prev,
        [postId]: {
          ...prev[postId],
          comments: [...(prev[postId]?.comments || []), newComment],
          text: ''
        }
      }));

      setPosts(prevPosts => prevPosts.map(p => {
        if (p.id === postId) {
          return { ...p, comments: p.comments + 1 };
        }
        return p;
      }));
    } catch (error) {
      console.error("Failed to post comment:", error);
      alert(error.message || "Không thể gửi bình luận");
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa bài viết này không?")) return;

    try {
      await communityService.deletePost(postId);
      setPosts(prevPosts => prevPosts.filter(post => post.id !== postId));
      fetchTopContributors();
    } catch (error) {
      console.error("Failed to delete post:", error);
      alert(error.message || "Không thể xóa bài viết");
    }
  };

  const displayName = user?.profile?.fullName || user?.username || 'Bạn';
  const displayAvatar = getAvatarUrl(user?.profile?.avatarUrl, displayName);

  return (
    <div className="min-h-screen bg-[#f4f9f6] pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main 12-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column (8 cols): Composer and Posts Feed */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Post Composer Card */}
            {isLoggedIn && (
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 shadow-sm p-4 sm:p-6">
                <form onSubmit={handlePostSubmit}>
                  <div className="flex gap-3 sm:gap-4">
                    {/* User avatar */}
                    <img 
                      src={displayAvatar} 
                      alt={displayName} 
                      className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-gray-100 object-cover shrink-0"
                    />
                    
                    {/* Text Input area */}
                    <div className="flex-grow min-w-0 space-y-3">
                      <input
                        type="text"
                        value={composerTitle}
                        onChange={(e) => setComposerTitle(e.target.value)}
                        placeholder="Tiêu đề bài viết..."
                        className="w-full bg-[#f4f9f6]/80 text-sm font-bold text-gray-800 placeholder-gray-400 px-3.5 sm:px-4 py-2.5 rounded-xl border-0 focus:ring-2 focus:ring-[#064E3B]/20 outline-none"
                      />
                      <textarea 
                        value={composerText}
                        onChange={(e) => setComposerText(e.target.value)}
                        placeholder="Bạn muốn chia sẻ điều gì hôm nay?"
                        rows="3"
                        className="w-full bg-[#f4f9f6]/80 text-sm text-gray-800 placeholder-gray-400 p-3.5 sm:p-4 rounded-2xl border-0 focus:ring-2 focus:ring-[#064E3B]/20 outline-none resize-none"
                      ></textarea>
                    </div>
                  </div>

                  {/* Composer footer tools */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-gray-50 mt-4 pt-4">
                    <div className="flex flex-wrap gap-1 sm:gap-3 text-xs font-semibold text-gray-500">
                      <button 
                        type="button" 
                        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 hover:bg-gray-50 rounded-xl transition-all cursor-pointer"
                      >
                        <ImageIcon size={16} className="text-emerald-500" />
                        <span>Ảnh</span>
                      </button>
                      
                      <button 
                        type="button" 
                        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 hover:bg-gray-50 rounded-xl transition-all cursor-pointer"
                      >
                        <TagIcon size={16} className="text-blue-500" />
                        <span>Gắn thẻ</span>
                      </button>
                      
                      <button 
                        type="button" 
                        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 hover:bg-gray-50 rounded-xl transition-all cursor-pointer"
                      >
                        <Smile size={16} className="text-amber-500" />
                        <span>Cảm xúc</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <select
                        value={composerCategory}
                        onChange={(e) => setComposerCategory(e.target.value)}
                        className="flex-1 sm:flex-initial bg-[#f4f9f6] text-xs font-semibold text-[#064E3B] border border-emerald-100 rounded-xl px-3 py-2.5 sm:py-2 outline-none focus:ring-2 focus:ring-[#064E3B]/20 cursor-pointer"
                      >
                        <option value="Discussion">Discussion</option>
                        <option value="Question">Question</option>
                        <option value="Study Group">Study Group</option>
                        <option value="Success Story">Success Story</option>
                      </select>

                      <button 
                        type="submit" 
                        disabled={!composerTitle.trim() || !composerText.trim()}
                        className="px-5 sm:px-6 py-2.5 bg-[#064E3B] hover:bg-[#043427] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer shrink-0"
                      >
                        Đăng bài
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}

            {/* Posts Feed */}
            <div className="space-y-6">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 space-y-4 bg-white rounded-3xl border border-gray-100 shadow-sm">
                  <Loader2 size={40} className="text-[#064E3B] animate-spin" />
                  <p className="text-sm font-semibold text-gray-500">Đang tải bảng tin cộng đồng...</p>
                </div>
              ) : posts.length === 0 ? (
                <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-10 text-center space-y-4">
                  <p className="text-gray-500 font-semibold">Chưa có bài đăng nào trong cộng đồng.</p>
                  <p className="text-xs text-gray-400">Hãy là người đầu tiên chia sẻ suy nghĩ hoặc câu hỏi của bạn!</p>
                </div>
              ) : (
                posts.map((post) => (
                  <div
                    key={post.id}
                    ref={(node) => { postRefs.current[String(post.id)] = node; }}
                    className={`bg-white rounded-2xl sm:rounded-3xl border border-gray-100 shadow-sm p-4 sm:p-6 space-y-4 hover:shadow-md transition-all ${
                      highlightedPostId === String(post.id) ? 'ring-2 ring-emerald-400 border-emerald-200 shadow-lg' : ''
                    }`}
                  >
                    
                    {/* Feed Item Header */}
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <img 
                          src={getAvatarUrl(post.author.avatar, post.author.name)} 
                          alt={post.author.name} 
                          className="w-10 h-10 rounded-full border border-gray-100 object-cover"
                        />
                        <div>
                          <h4 className="text-sm font-extrabold text-gray-900">{post.author.name}</h4>
                          <p className="text-[10px] text-gray-400 font-semibold mt-0.5">{formatTimeAgo(post.time)}</p>
                        </div>
                      </div>

                      <span className={`px-3 py-1 border text-[10px] font-black rounded-full uppercase tracking-wider ${getCategoryStyle(post.category)}`}>
                        {post.category}
                      </span>
                    </div>

                    {/* Title & Body */}
                    <div className="space-y-2">
                      <h3 className="text-base font-extrabold text-gray-900 leading-snug">{post.title}</h3>
                      <p className="text-xs text-gray-500 leading-relaxed font-medium whitespace-pre-wrap">{post.content}</p>
                    </div>

                    {/* Feed Item Footer Actions */}
                    <div className="flex items-center gap-6 pt-2 border-t border-gray-50 text-xs font-semibold text-gray-500">
                      <button 
                        onClick={() => handleLike(post.id)}
                        className={`flex items-center gap-1.5 py-1.5 hover:text-emerald-600 transition-colors cursor-pointer ${
                          post.liked ? 'text-emerald-600 font-bold' : ''
                        }`}
                      >
                        <ThumbsUp size={16} className={post.liked ? 'fill-emerald-600' : ''} />
                        <span>{post.likes}</span>
                      </button>

                      <button 
                        onClick={() => toggleComments(post.id)}
                        className={`flex items-center gap-1.5 py-1.5 hover:text-blue-600 transition-colors cursor-pointer ${
                          postCommentsState[post.id]?.open ? 'text-blue-600 font-bold' : ''
                        }`}
                      >
                        <MessageSquare size={16} />
                        <span>{post.comments}</span>
                      </button>

                      {isLoggedIn && (post.authorId === user?.userId || user?.role === 'admin' || user?.role === 'manager') && (
                        <button 
                          onClick={() => handleDeletePost(post.id)}
                          className="flex items-center gap-1.5 py-1.5 hover:text-red-600 text-red-500 font-bold transition-colors cursor-pointer ml-auto"
                        >
                          <Trash2 size={16} />
                          <span>Xóa</span>
                        </button>
                      )}
                    </div>

                    {/* Comments Section */}
                    {postCommentsState[post.id]?.open && (
                      <div className="mt-4 pt-4 border-t border-gray-100 space-y-4">
                        {/* Comments List */}
                        <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                          {postCommentsState[post.id]?.loading ? (
                            <div className="text-center py-4 text-xs text-gray-400 font-semibold flex justify-center items-center gap-2">
                              <Loader2 size={14} className="text-[#064E3B] animate-spin" />
                              <span>Đang tải bình luận...</span>
                            </div>
                          ) : !postCommentsState[post.id]?.comments || postCommentsState[post.id].comments.length === 0 ? (
                            <p className="text-center py-4 text-xs text-gray-400 font-medium">Chưa có bình luận nào. Hãy là người đầu tiên!</p>
                          ) : (
                            postCommentsState[post.id].comments.map((comment) => (
                              <div
                                key={comment.id}
                                ref={(node) => { commentRefs.current[String(comment.id)] = node; }}
                                className={`flex gap-3 text-xs p-3 rounded-2xl border transition-all ${
                                  highlightedCommentId === String(comment.id)
                                    ? 'bg-blue-50 border-blue-200 ring-2 ring-blue-300'
                                    : 'bg-[#f4f9f6]/40 border-gray-50/50'
                                }`}
                              >
                                <img 
                                  src={getAvatarUrl(comment.author?.avatar, comment.author?.name)} 
                                  alt={comment.author?.name} 
                                  className="w-8 h-8 rounded-full border border-gray-100 object-cover shrink-0"
                                />
                                <div className="flex-grow space-y-1">
                                  <div className="flex justify-between items-center">
                                    <span className="font-extrabold text-gray-900">{comment.author?.name}</span>
                                    <span className="text-[9px] text-gray-400 font-semibold">{formatTimeAgo(comment.time)}</span>
                                  </div>
                                  <p className="text-gray-600 font-medium whitespace-pre-wrap leading-relaxed">{comment.content}</p>
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Post Comment Input */}
                        {isLoggedIn ? (
                          <form onSubmit={(e) => handleCommentSubmit(e, post.id)} className="flex gap-2">
                            <input 
                              type="text"
                              value={postCommentsState[post.id]?.text || ''}
                              onChange={(e) => handleCommentTextChange(post.id, e.target.value)}
                              placeholder="Viết bình luận của bạn..."
                              className="flex-grow bg-[#f4f9f6] text-xs text-gray-800 placeholder-gray-400 px-4 py-2.5 rounded-xl border-0 focus:ring-2 focus:ring-[#064E3B]/20 outline-none"
                            />
                            <button 
                              type="submit"
                              disabled={!(postCommentsState[post.id]?.text || '').trim()}
                              className="px-4 py-2.5 bg-[#064E3B] hover:bg-[#043427] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer shrink-0"
                            >
                              Gửi
                            </button>
                          </form>
                        ) : (
                          <p className="text-center text-[11px] text-[#064E3B] font-semibold bg-[#f4f9f6] py-2 rounded-xl border border-dashed border-emerald-200">
                            Bạn cần đăng nhập để bình luận.
                          </p>
                        )}
                      </div>
                    )}

                  </div>
                ))
              )}
            </div>

          </div>

          {/* Right Column (4 cols): Contributors, Events, Rules */}
          <div className="lg:col-span-4 space-y-8">
            
            {/* Top Contributors Card */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <Award size={18} className="text-emerald-600" />
                  <h3 className="font-extrabold text-gray-900 text-sm sm:text-base tracking-tight">Top Đóng Góp</h3>
                </div>
              </div>

              {/* Contributors list */}
              <div className="space-y-4 mb-6">
                {topContributors.length === 0 ? (
                  <p className="text-xs text-gray-400 font-medium text-center py-4">Chưa có đóng góp nào</p>
                ) : (
                  topContributors.map((contributor) => (
                    <div key={contributor.userId} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className={`w-5 text-center text-sm font-extrabold ${
                          contributor.rank === 1 ? 'text-yellow-500' :
                          contributor.rank === 2 ? 'text-gray-400' :
                          contributor.rank === 3 ? 'text-amber-600' : 'text-gray-400'
                        }`}>
                          {contributor.rank}
                        </span>
                        <img 
                          src={getAvatarUrl(contributor.avatar, contributor.name)} 
                          alt={contributor.name} 
                          className="w-9 h-9 rounded-full object-cover border border-gray-50"
                        />
                        <div>
                          <h4 className="text-xs font-bold text-gray-900">{contributor.name}</h4>
                          <p className="text-[10px] text-gray-400 font-semibold">{contributor.points.toLocaleString()} điểm ({contributor.postCount} bài)</p>
                        </div>
                      </div>
                      {contributor.rank === 1 && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] border border-white shadow-sm mr-1"></span>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* View all button */}
              <button className="w-full py-2.5 border border-gray-200 hover:bg-gray-50 text-gray-600 text-xs font-bold rounded-2xl transition-all cursor-pointer">
                Xem toàn bộ
              </button>
            </div>

            {/* Upcoming Events Card */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-6">
              <h3 className="font-extrabold text-gray-900 text-sm sm:text-base tracking-tight">Sự Kiện Sắp Tới</h3>
              
              <div className="space-y-4">
                {events.length === 0 ? (
                  <p className="text-xs text-gray-400 font-medium text-center py-4">Chưa có sự kiện nào sắp tới</p>
                ) : (
                  events.map(event => (
                    <div 
                      key={event._id || event.id} 
                      onClick={() => setSelectedEvent(event)}
                      className="flex gap-4 items-start p-2 rounded-2xl hover:bg-gray-50/80 transition-all cursor-pointer border border-transparent hover:border-gray-100"
                    >
                      {/* Date badge */}
                      <div className="bg-[#f4f9f6] border border-emerald-50 rounded-2xl p-2.5 text-center w-12 shrink-0">
                        <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">{event.month}</p>
                        <p className="text-lg font-black text-gray-900 mt-0.5 leading-none">{event.day}</p>
                      </div>

                      <div className="space-y-2">
                        <div>
                          <h4 className="text-xs font-extrabold text-gray-900 leading-snug hover:text-[#064E3B] transition-colors">{event.title}</h4>
                          <p className="text-[10px] text-gray-400 font-semibold mt-1">{event.time} • {event.location}</p>
                        </div>
                        
                        <button className="text-[10px] font-extrabold text-emerald-600 hover:text-[#064E3B] flex items-center gap-0.5 cursor-pointer">
                          <span>Chi tiết sự kiện</span>
                          <ChevronRight size={10} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Community Rules Card */}
            <div className="bg-[#064E3B] rounded-3xl p-6 text-white shadow-lg shadow-emerald-950/20 space-y-6">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                  <ShieldAlert size={16} className="text-emerald-300" />
                </div>
                <h3 className="font-extrabold text-sm tracking-wide">Quy Tắc Cộng Đồng</h3>
              </div>

              <ul className="space-y-4 text-[11px] sm:text-xs text-emerald-100/90 font-medium">
                <li className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 shrink-0 mt-1.5"></span>
                  <span>Tôn trọng và giúp đỡ các thành viên khác.</span>
                </li>
                
                <li className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 shrink-0 mt-1.5"></span>
                  <span>Không đăng nội dung quảng cáo hoặc rác.</span>
                </li>

                <li className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 shrink-0 mt-1.5"></span>
                  <span>Sử dụng ngôn từ văn minh, lịch sự.</span>
                </li>
              </ul>

              <Link 
                to="/terms-of-service" 
                className="block w-full text-center py-3 bg-white hover:bg-emerald-50 text-[#064E3B] text-xs font-bold rounded-2xl transition-all shadow-sm"
              >
                Đọc toàn bộ quy tắc
              </Link>
            </div>

          </div>

        </div>

      </div>

      {/* Event Detail Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-gray-100 transform transition-all scale-100 duration-300">
            {isEditingEvent ? (
              <form onSubmit={handleSaveEvent} className="p-6 space-y-4 max-h-[85vh] overflow-y-auto">
                <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                  <h3 className="text-sm font-black text-gray-900">
                    Chỉnh Sửa Thông Tin Sự Kiện
                  </h3>
                  <button 
                    type="button"
                    onClick={() => setIsEditingEvent(false)}
                    className="text-gray-400 hover:text-gray-600 font-bold text-sm"
                  >
                    ✕
                  </button>
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#064E3B] uppercase tracking-wider">Tiêu đề sự kiện</label>
                  <input
                    type="text"
                    required
                    value={editEventForm.title}
                    onChange={e => setEditEventForm({ ...editEventForm, title: e.target.value })}
                    className="w-full bg-[#f4f9f6] text-xs text-gray-800 px-3 py-2.5 rounded-xl border border-emerald-100/50 focus:ring-2 focus:ring-[#064E3B]/20 outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-[#064E3B] uppercase tracking-wider">Tháng (TH11)</label>
                    <input
                      type="text"
                      required
                      value={editEventForm.month}
                      onChange={e => setEditEventForm({ ...editEventForm, month: e.target.value })}
                      className="w-full bg-[#f4f9f6] text-xs text-gray-800 px-3 py-2.5 rounded-xl border border-emerald-100/50 focus:ring-2 focus:ring-[#064E3B]/20 outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-[#064E3B] uppercase tracking-wider">Ngày</label>
                    <input
                      type="text"
                      required
                      value={editEventForm.day}
                      onChange={e => setEditEventForm({ ...editEventForm, day: e.target.value })}
                      className="w-full bg-[#f4f9f6] text-xs text-gray-800 px-3 py-2.5 rounded-xl border border-emerald-100/50 focus:ring-2 focus:ring-[#064E3B]/20 outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-[#064E3B] uppercase tracking-wider">Giờ</label>
                    <input
                      type="text"
                      required
                      value={editEventForm.time}
                      onChange={e => setEditEventForm({ ...editEventForm, time: e.target.value })}
                      className="w-full bg-[#f4f9f6] text-xs text-gray-800 px-3 py-2.5 rounded-xl border border-emerald-100/50 focus:ring-2 focus:ring-[#064E3B]/20 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-[#064E3B] uppercase tracking-wider">Thời lượng</label>
                    <input
                      type="text"
                      required
                      value={editEventForm.duration}
                      onChange={e => setEditEventForm({ ...editEventForm, duration: e.target.value })}
                      className="w-full bg-[#f4f9f6] text-xs text-gray-800 px-3 py-2.5 rounded-xl border border-emerald-100/50 focus:ring-2 focus:ring-[#064E3B]/20 outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-[#064E3B] uppercase tracking-wider">Người tổ chức</label>
                    <input
                      type="text"
                      required
                      value={editEventForm.organizer}
                      onChange={e => setEditEventForm({ ...editEventForm, organizer: e.target.value })}
                      className="w-full bg-[#f4f9f6] text-xs text-gray-800 px-3 py-2.5 rounded-xl border border-emerald-100/50 focus:ring-2 focus:ring-[#064E3B]/20 outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#064E3B] uppercase tracking-wider">Địa điểm</label>
                  <input
                    type="text"
                    required
                    value={editEventForm.location}
                    onChange={e => setEditEventForm({ ...editEventForm, location: e.target.value })}
                    className="w-full bg-[#f4f9f6] text-xs text-gray-800 px-3 py-2.5 rounded-xl border border-emerald-100/50 focus:ring-2 focus:ring-[#064E3B]/20 outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#064E3B] uppercase tracking-wider">Đường dẫn Zoom (Zoom Link)</label>
                  <input
                    type="text"
                    required
                    value={editEventForm.zoomLink}
                    onChange={e => setEditEventForm({ ...editEventForm, zoomLink: e.target.value })}
                    className="w-full bg-[#f4f9f6] text-xs text-gray-800 px-3 py-2.5 rounded-xl border border-emerald-100/50 focus:ring-2 focus:ring-[#064E3B]/20 outline-none font-mono"
                    placeholder="https://zoom.us/..."
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#064E3B] uppercase tracking-wider">Mô tả sự kiện</label>
                  <textarea
                    required
                    rows="3"
                    value={editEventForm.description}
                    onChange={e => setEditEventForm({ ...editEventForm, description: e.target.value })}
                    className="w-full bg-[#f4f9f6] text-xs text-gray-800 p-3 rounded-xl border border-emerald-100/50 focus:ring-2 focus:ring-[#064E3B]/20 outline-none resize-none"
                  ></textarea>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingEvent(false)}
                    className="flex-grow py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 text-xs font-bold rounded-2xl transition-all cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="flex-grow py-3 bg-[#064E3B] hover:bg-[#043427] text-white text-xs font-bold rounded-2xl transition-all cursor-pointer shadow-sm"
                  >
                    Lưu thay đổi
                  </button>
                </div>
              </form>
            ) : (
              <>
                {/* Modal Image Header */}
                <div className="relative h-48 w-full bg-emerald-950">
                  <img 
                    src={selectedEvent.image} 
                    alt={selectedEvent.title} 
                    className="w-full h-full object-cover opacity-80"
                  />
                  <button 
                    onClick={() => setSelectedEvent(null)}
                    className="absolute top-4 right-4 bg-black/45 hover:bg-black/65 text-white w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer font-bold text-sm"
                  >
                    ✕
                  </button>
                  <div className="absolute bottom-4 left-6 right-6">
                    <span className="px-3 py-1 bg-emerald-600 text-white text-[10px] font-black rounded-full uppercase tracking-wider">
                      Sự kiện
                    </span>
                    <h3 className="text-lg font-black text-white mt-2 drop-shadow-md leading-tight">
                      {selectedEvent.title}
                    </h3>
                  </div>
                </div>

                {/* Modal Content */}
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1 bg-[#f4f9f6] p-3 rounded-2xl border border-emerald-50">
                      <span className="text-gray-400 font-semibold">Thời gian</span>
                      <p className="font-extrabold text-[#064E3B]">{selectedEvent.day} {selectedEvent.month} • {selectedEvent.time}</p>
                    </div>
                    <div className="space-y-1 bg-[#f4f9f6] p-3 rounded-2xl border border-emerald-50">
                      <span className="text-gray-400 font-semibold">Thời lượng</span>
                      <p className="font-extrabold text-[#064E3B]">{selectedEvent.duration}</p>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs">
                    <span className="text-gray-400 font-semibold">Địa điểm</span>
                    <p className="font-bold text-gray-800">{selectedEvent.location}</p>
                  </div>

                  {selectedEvent.zoomLink && (
                    <div className="space-y-1 text-xs">
                      <span className="text-gray-400 font-semibold">Đường dẫn Zoom</span>
                      <p className="font-bold text-emerald-700 break-all">{selectedEvent.zoomLink}</p>
                    </div>
                  )}

                  <div className="space-y-1 text-xs">
                    <span className="text-gray-400 font-semibold">Người tổ chức</span>
                    <p className="font-bold text-gray-800">{selectedEvent.organizer}</p>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <span className="text-gray-400 font-semibold">Mô tả chi tiết</span>
                    <p className="text-gray-600 font-medium leading-relaxed">{selectedEvent.description}</p>
                  </div>

                  {/* Modal Actions */}
                  <div className="flex gap-3 pt-2">
                    <button 
                      onClick={() => setSelectedEvent(null)}
                      className="flex-grow py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 text-xs font-bold rounded-2xl transition-all cursor-pointer"
                    >
                      Đóng
                    </button>
                    {user?.role === 'admin' && (
                      <button 
                        onClick={() => setIsEditingEvent(true)}
                        className="flex-grow py-3 border border-[#064E3B] hover:bg-emerald-50 text-[#064E3B] text-xs font-bold rounded-2xl transition-all cursor-pointer"
                      >
                        Chỉnh sửa
                      </button>
                    )}
                    <button 
                      onClick={() => handleRegisterEvent(selectedEvent)}
                      disabled={registeringEventId === selectedEvent.id || registeringEventId === selectedEvent._id}
                      className="flex-grow py-3 bg-[#064E3B] hover:bg-[#043427] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-2xl transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5"
                    >
                      {registeringEventId === selectedEvent.id || registeringEventId === selectedEvent._id ? (
                        <>
                          <Loader2 size={14} className="animate-spin" />
                          <span>Đang đăng ký...</span>
                        </>
                      ) : (
                        <span>Đăng ký tham gia</span>
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Community;
