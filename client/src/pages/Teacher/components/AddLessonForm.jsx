import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, Trash2, Bold, Italic, Underline, List, Link as LinkIcon, Image as ImageIcon, Plus, FileText } from 'lucide-react';
import { createLesson, updateLesson, uploadDocumentAPI } from '../../../services/api';
import { toast } from '../../../components/common/Toast';

const AddLessonForm = ({ courseId, initialData, onCancel, onSave }) => {
  const [title, setTitle] = useState(initialData?.title || '');
  const [videoFile, setVideoFile] = useState(null);
  const [videoUrl, setVideoUrl] = useState(initialData?.videoUrl || '');
  const [content, setContent] = useState(initialData?.description || '');
  const [saving, setSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [duration, setDuration] = useState(initialData?.duration || '');
  const [attachments, setAttachments] = useState(initialData?.attachments || []);
  
  const fileInputRef = useRef(null);
  const attachmentInputRef = useRef(null);

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setVideoFile(file);
      setVideoUrl(''); // Xóa URL cũ nếu chọn file mới

      // Tự động lấy thời lượng video
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadedmetadata = function() {
        window.URL.revokeObjectURL(video.src);
        const minutes = Math.floor(video.duration / 60);
        const seconds = Math.floor(video.duration % 60);
        setDuration(`${minutes}:${seconds < 10 ? '0' : ''}${seconds}`);
      };
      video.src = URL.createObjectURL(file);
    }
  };

  useEffect(() => {
    if (!videoUrl || videoFile) return;

    // Lấy Youtube ID từ URL
    const match = videoUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/);
    const videoId = match ? match[1] : null;

    if (videoId) {
      const loadYoutubeApi = () => {
        return new Promise((resolve) => {
          if (window.YT && window.YT.Player) {
            resolve(window.YT);
            return;
          }
          const tag = document.createElement('script');
          tag.src = 'https://www.youtube.com/iframe_api';
          const firstScriptTag = document.getElementsByTagName('script')[0];
          firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
          window.onYouTubeIframeAPIReady = () => resolve(window.YT);
        });
      };

      loadYoutubeApi().then((YT) => {
        let playerDiv = document.getElementById('hidden-yt-player');
        if (!playerDiv) {
          playerDiv = document.createElement('div');
          playerDiv.id = 'hidden-yt-player';
          playerDiv.style.display = 'none';
          document.body.appendChild(playerDiv);
        }

        const player = new YT.Player('hidden-yt-player', {
          height: '0',
          width: '0',
          videoId: videoId,
          events: {
            onReady: (event) => {
              const seconds = event.target.getDuration();
              if (seconds > 0) {
                const m = Math.floor(seconds / 60);
                const s = Math.floor(seconds % 60);
                setDuration(`${m}:${s < 10 ? '0' : ''}${s}`);
                toast.success("Đã lấy thời lượng YouTube tự động!");
              }
              event.target.destroy();
              if (document.getElementById('hidden-yt-player')) document.getElementById('hidden-yt-player').remove();
            },
            onError: (event) => {
              if (document.getElementById('hidden-yt-player')) document.getElementById('hidden-yt-player').remove();
            }
          }
        });
      });
    }
  }, [videoUrl, videoFile]);

  const handleAttachmentSelect = async (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      setIsUploading(true);
      try {
        const uploadedUrls = [];
        for (const file of files) {
          const res = await uploadDocumentAPI(file);
          uploadedUrls.push({ url: res.url, name: file.name });
        }
        setAttachments(prev => [...prev, ...uploadedUrls]);
        toast.success('Tải lên tài liệu thành công!');
      } catch (err) {
        toast.error(err.message || 'Lỗi khi tải tài liệu lên');
      } finally {
        setIsUploading(false);
      }
    }
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!title.trim()) return toast.warning('Vui lòng nhập tiêu đề bài giảng!');
    setSaving(true);
    try {
      let finalVideoUrl = videoUrl;

      // Nếu có file video mới thì ưu tiên upload file
      if (videoFile) {
        toast.info("Đang tải video lên, vui lòng đợi...");
        const res = await uploadDocumentAPI(videoFile);
        finalVideoUrl = res.url;
      }

      const payload = {
        title,
        type: finalVideoUrl ? 'video' : 'reading',
        description: content,
        videoUrl: finalVideoUrl,
        duration: duration || '0:00',
        attachments: attachments.map(a => {
          if (typeof a === 'string') return { name: a.split('/').pop(), url: a };
          return { name: a.name, url: a.url };
        }),
        isFree: false
      };
      
      if (initialData?._id) {
        await updateLesson(initialData._id, payload);
      } else {
        await createLesson(courseId, payload);
      }
      toast.success('Lưu bài giảng thành công!');
      onSave(); // return to list and refresh
    } catch (err) {
      toast.error(err.message || 'Lỗi khi lưu bài giảng');
    } finally {
      setSaving(false);
    }
  };
  
  return (
    <div className="max-w-6xl mx-auto pb-20">
      <div className="mb-6">
        <button onClick={onCancel} className="flex items-center gap-2 text-gray-600 hover:text-gray-900 font-bold transition-colors">
          <span className="text-xl">←</span> {initialData ? 'Chỉnh sửa bài giảng' : 'Thêm bài giảng mới'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Tiêu đề bài giảng</label>
            <input 
              type="text" 
              placeholder="Nhập tên bài giảng tại đây..." 
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition-all text-lg font-semibold"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <label className="block text-sm font-semibold text-gray-700">Video bài giảng</label>
              <span className="text-xs text-gray-400">MP4, Max 500MB</span>
            </div>
            <input 
              type="file" 
              accept="video/mp4,video/x-m4v,video/*" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileSelect}
            />
            
            <div 
              className="border-2 border-dashed border-green-200 bg-green-50/30 rounded-xl p-8 flex flex-col items-center justify-center text-center hover:bg-green-50/50 cursor-pointer transition-colors mb-4"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-3">
                <UploadCloud size={24} />
              </div>
              <p className="text-sm font-bold text-gray-800 mb-1">Tải video bài giảng lên</p>
              <p className="text-xs text-gray-500">Kéo và thả tệp hoặc <span className="text-green-600 font-semibold underline">chọn từ máy tính</span></p>
            </div>

            {videoFile ? (
              <div className="bg-gray-50 rounded-lg p-3 border border-gray-100 flex justify-between items-center">
                <span className="text-xs font-semibold text-gray-700 flex items-center gap-2 truncate">🎬 {videoFile.name}</span>
                <button onClick={() => setVideoFile(null)} className="text-red-500 hover:text-red-700"><Trash2 size={16} /></button>
              </div>
            ) : videoUrl ? (
              <div className="bg-gray-50 rounded-lg p-3 border border-gray-100 flex justify-between items-center">
                <span className="text-xs font-semibold text-gray-700 flex items-center gap-2 truncate">
                  <a href={videoUrl} target="_blank" rel="noreferrer" className="hover:underline text-[#1f3f2d]">🎬 Xem Video bài giảng</a>
                </span>
                <button onClick={() => setVideoUrl('')} className="text-red-500 hover:text-red-700"><Trash2 size={16} /></button>
              </div>
            ) : null}

            {!videoFile && !videoUrl && (
              <div className="mt-4 border-t border-gray-100 pt-4">
                <label className="block text-xs font-semibold text-gray-500 mb-2">Hoặc dán link YouTube/Vimeo (Tùy chọn)</label>
                <input 
                  type="text" 
                  placeholder="https://youtube.com/watch?v=..." 
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition-all text-sm"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                />
              </div>
            )}
            
            <div className="mt-4 border-t border-gray-100 pt-4">
              <label className="block text-xs font-semibold text-gray-500 mb-2">Thời lượng video (Phút:Giây)</label>
              <input 
                type="text" 
                placeholder="Ví dụ: 10:30"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none text-sm"
              />
              <p className="text-[10px] text-gray-400 mt-1">Hệ thống sẽ tự động trích xuất thời lượng nếu bạn tải file video lên.</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <label className="block text-sm font-semibold text-gray-700 mb-4">Nội dung bài học & Ghi chú</label>
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="bg-gray-50 border-b border-gray-200 p-2 flex gap-1">
                <button type="button" className="p-2 hover:bg-gray-200 rounded text-gray-700"><Bold size={16}/></button>
                <button type="button" className="p-2 hover:bg-gray-200 rounded text-gray-700"><Italic size={16}/></button>
                <button type="button" className="p-2 hover:bg-gray-200 rounded text-gray-700"><Underline size={16}/></button>
                <div className="w-px h-5 bg-gray-300 my-auto mx-1"></div>
                <button type="button" className="p-2 hover:bg-gray-200 rounded text-gray-700"><List size={16}/></button>
                <div className="w-px h-5 bg-gray-300 my-auto mx-1"></div>
                <button type="button" className="p-2 hover:bg-gray-200 rounded text-gray-700"><LinkIcon size={16}/></button>
                <button type="button" className="p-2 hover:bg-gray-200 rounded text-gray-700"><ImageIcon size={16}/></button>
              </div>
              <textarea 
                placeholder="Bắt đầu soạn thảo nội dung bài học tại đây..." 
                rows={8} 
                className="w-full px-4 py-4 outline-none resize-none text-sm"
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Right Column (Aside) */}
        <div className="space-y-6">
          <div className="bg-[#10B981] rounded-2xl shadow-sm p-5 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
            <div className="flex items-center gap-2 mb-3">
              <span className="px-2 py-0.5 bg-black/20 rounded text-[10px] font-bold uppercase tracking-wider">Preview</span>
              <span className="text-xs text-green-100">Bài giảng số 12</span>
            </div>
            <h3 className="text-xl font-bold mb-2 leading-tight">{title || 'Chưa có tiêu đề'}</h3>
            <div className="flex items-center gap-3 text-xs text-green-100 font-medium">
              <span className="flex items-center gap-1">⏱ 45 Phút</span>
              <span className="flex items-center gap-1">📄 3 Tài liệu</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex justify-between items-center mb-4">
              <h4 className="font-bold text-gray-900 text-sm">Tài liệu đính kèm</h4>
              <input 
                type="file" 
                multiple
                accept=".pdf,.doc,.docx"
                className="hidden"
                ref={attachmentInputRef}
                onChange={handleAttachmentSelect}
              />
              <button 
                type="button"
                onClick={() => attachmentInputRef.current?.click()} 
                disabled={isUploading}
                className="text-xs font-bold text-green-600 flex items-center gap-1 hover:text-green-700 disabled:opacity-50"
              >
                <Plus size={14}/> {isUploading ? 'Đang tải...' : 'Thêm tài liệu'}
              </button>
            </div>
            <div className="space-y-3">
              {attachments.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4">Chưa có tài liệu đính kèm</p>
              ) : (
                attachments.map((file, index) => {
                  const fileName = typeof file === 'string' ? file.split('/').pop() : file.name;
                  const fileUrl = typeof file === 'string' ? file : file.url;
                  
                  return (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="w-8 h-8 bg-blue-100 text-blue-500 rounded-lg flex items-center justify-center shrink-0">
                          <FileText size={16}/>
                        </div>
                        <div className="min-w-0">
                          <a href={fileUrl} target="_blank" rel="noreferrer" className="text-xs font-bold text-gray-900 leading-tight truncate hover:underline block">
                            {(() => {
                              try { return decodeURIComponent(fileName); } 
                              catch(e) { return fileName; }
                            })()}
                          </a>
                        </div>
                      </div>
                      <button type="button" onClick={() => removeAttachment(index)} className="text-gray-400 hover:text-red-500 shrink-0"><Trash2 size={14}/></button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="bg-green-50 rounded-2xl p-5 border border-green-100">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-6 h-6 rounded-full bg-green-200 text-green-700 flex items-center justify-center">💡</div>
              <h4 className="font-bold text-green-800 text-sm">Mẹo chuyên gia</h4>
            </div>
            <p className="text-xs text-green-700 leading-relaxed">
              Sử dụng tệp PDF thay vì hình ảnh để giúp học viên dễ dàng in ấn và tra cứu từ vựng hơn.
            </p>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-100 p-4 z-50">
        <div className="max-w-6xl mx-auto flex justify-end gap-3">
          <button type="button" onClick={onCancel} className="px-5 py-2.5 font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">
            Hủy bỏ
          </button>
          <button 
            type="button"
            onClick={handleSave} 
            disabled={saving}
            className="px-6 py-2.5 bg-[#1f3f2d] text-white font-bold rounded-xl hover:bg-[#152a1e] transition-colors disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : (initialData ? 'Cập nhật bài giảng' : 'Lưu bài giảng')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddLessonForm;
