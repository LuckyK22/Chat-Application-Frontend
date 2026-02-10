import React, { useEffect, useRef, useState } from 'react';
import { Modal } from 'antd';
import { PhoneFilled, VideoCameraOutlined } from '@ant-design/icons';
import '../CSS/incoming-call-modal.css';

/**
 * IncomingCallModal
 * 
 * Shows a modal when receiving a call with:
 * - Caller information
 * - Preview of receiver's own camera
 * - Accept/Reject buttons
 */
export default function IncomingCallModal({ 
    visible, 
    callerInfo, 
    onAccept, 
    onReject 
}) {
    const previewVideoRef = useRef(null);
    const previewStreamRef = useRef(null);
    const [hasPreview, setHasPreview] = useState(false);
    const [previewError, setPreviewError] = useState(null);
    const audioRef = useRef(null);

    // Get camera preview when modal opens
    useEffect(() => {
        if (!visible) {
            stopPreview();
            return;
        }

        startPreview();
        
        // Play ringtone
        if (audioRef.current) {
            audioRef.current.play().catch(err => {
                console.log('Could not play ringtone:', err);
            });
        }

        return () => {
            stopPreview();
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.currentTime = 0;
            }
        };
    }, [visible]);

    const startPreview = async () => {
        try {
            console.log('📹 Starting camera preview...');
            
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    facingMode: 'user'
                },
                audio: false // Don't need audio for preview
            });

            previewStreamRef.current = stream;
            
            if (previewVideoRef.current) {
                previewVideoRef.current.srcObject = stream;
                setHasPreview(true);
                console.log('✅ Camera preview started');
            }
        } catch (err) {
            console.error('❌ Error starting preview:', err);
            
            let errorMessage = 'Camera not available';
            if (err.name === 'NotAllowedError') {
                errorMessage = 'Camera permission denied';
            } else if (err.name === 'NotFoundError') {
                errorMessage = 'No camera found';
            } else if (err.name === 'NotReadableError') {
                errorMessage = 'Camera is in use';
            }
            
            setPreviewError(errorMessage);
        }
    };

    const stopPreview = () => {
        if (previewStreamRef.current) {
            previewStreamRef.current.getTracks().forEach(track => {
                track.stop();
                console.log('⏹️ Stopped preview track:', track.kind);
            });
            previewStreamRef.current = null;
        }
        
        if (previewVideoRef.current) {
            previewVideoRef.current.srcObject = null;
        }
        
        setHasPreview(false);
        setPreviewError(null);
    };

    const handleAccept = () => {
        console.log('✅ Accepting call');
        stopPreview();
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        }
        onAccept();
    };

    const handleReject = () => {
        console.log('❌ Rejecting call');
        stopPreview();
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        }
        onReject();
    };

    const callerName = callerInfo?.displayName || callerInfo?.username || 'Unknown User';
    const callerAvatar = callerInfo?.avatar || 
        `https://ui-avatars.com/api/?name=${encodeURIComponent(callerName)}&background=a855f7&color=fff&size=200`;

    return (
        <>
            {/* Ringtone audio */}
            <audio ref={audioRef} loop>
                {/* Add your ringtone here */}
                {/* <source src="/ringtone.mp3" type="audio/mpeg" /> */}
            </audio>

            <Modal
                open={visible}
                footer={null}
                closable={false}
                centered
                width={600}
                className="incoming-call-modal"
                maskClosable={false}
                bodyStyle={{
                    padding: 0,
                    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                    borderRadius: '20px',
                    overflow: 'hidden'
                }}
            >
                <div className="incoming-modal-container">
                    {/* Header with caller info */}
                    <div className="incoming-modal-header">
                        <div className="caller-avatar-container">
                            <div className="avatar-rings">
                                <div className="avatar-ring ring-1"></div>
                                <div className="avatar-ring ring-2"></div>
                                <div className="avatar-ring ring-3"></div>
                            </div>
                            <img 
                                src={callerAvatar}
                                alt={callerName}
                                className="caller-avatar-img"
                                onError={(e) => {
                                    e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(callerName)}&background=6366f1&color=fff&size=200`;
                                }}
                            />
                        </div>
                        
                        <h2 className="caller-name">{callerName}</h2>
                        <p className="call-type">
                            <VideoCameraOutlined style={{ marginRight: '8px' }} />
                            Incoming video call
                        </p>
                    </div>

                    {/* Camera preview section */}
                    <div className="preview-section">
                        <div className="preview-label">Your camera</div>
                        <div className="preview-container">
                            {hasPreview && (
                                <video
                                    ref={previewVideoRef}
                                    autoPlay
                                    muted
                                    playsInline
                                    className="preview-video"
                                />
                            )}
                            
                            {!hasPreview && !previewError && (
                                <div className="preview-loading">
                                    <div className="loading-spinner"></div>
                                    <p>Starting camera...</p>
                                </div>
                            )}
                            
                            {previewError && (
                                <div className="preview-error">
                                    <VideoCameraOutlined className="error-icon" />
                                    <p>{previewError}</p>
                                    <span className="error-hint">
                                        You can still answer the call
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Action buttons */}
                    <div className="incoming-modal-actions">
                        <button 
                            className="action-btn reject-btn"
                            onClick={handleReject}
                        >
                            <div className="btn-icon-wrapper btn-icon-red">
                                <PhoneFilled 
                                    className="btn-icon"
                                    style={{ transform: 'rotate(135deg)' }} 
                                />
                            </div>
                            <span className="btn-label">Decline</span>
                        </button>

                        <button 
                            className="action-btn accept-btn"
                            onClick={handleAccept}
                        >
                            <div className="btn-icon-wrapper btn-icon-green">
                                <PhoneFilled className="btn-icon" />
                            </div>
                            <span className="btn-label">Accept</span>
                        </button>
                    </div>
                </div>
            </Modal>
        </>
    );
}