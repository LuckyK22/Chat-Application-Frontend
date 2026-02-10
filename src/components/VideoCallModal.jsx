import React, { useEffect, useRef, useState, useCallback } from "react";
import { Modal, message as antMessage } from "antd";
import { 
    PhoneFilled, 
    VideoCameraOutlined,
    AudioOutlined,
    AudioMutedOutlined,
    ExpandOutlined,
    ShrinkOutlined
} from "@ant-design/icons";
import { useVideoCall } from "./VideoCallManager";
import "../CSS/style.css";

export default function VideoCallModal({ 
    visible, 
    onClose, 
    currentUser, 
    targetUser,
    socket,
    incomingCall = null
}) {
    const { manager } = useVideoCall();
    
    const localVideoRef = useRef(null);
    const remoteVideoRef = useRef(null);
    const pipRef = useRef(null);
    
    const [callState, setCallState] = useState(incomingCall ? 'incoming' : 'idle');
    const [hasLocalVideo, setHasLocalVideo] = useState(false);
    const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoOff, setIsVideoOff] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [callDuration, setCallDuration] = useState(0);
    
    // PIP state - starts in bottom-right corner
    const [pipPosition, setPipPosition] = useState({ 
        bottom: 100, 
        right: 20 
    });
    const [pipSize, setPipSize] = useState({ 
        width: 240, 
        height: 180 
    });
    const [isDragging, setIsDragging] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0 });
    
    const callTimerRef = useRef(null);
    const isProcessingRef = useRef(false);
    const hasAutoAcceptedRef = useRef(false);

    console.log('📱 VideoCallModal:', {
        visible,
        callState,
        hasLocalVideo,
        hasRemoteVideo
    });

    // Setup call manager
    useEffect(() => {
        if (!manager || !socket) return;

        manager.setSocket(socket);
        
        manager.setCallbacks({
            onLocalStream: (stream) => {
                console.log('✅ Local stream');
                if (localVideoRef.current) {
                    localVideoRef.current.srcObject = stream;
                    setHasLocalVideo(true);
                }
            },
            onRemoteStream: (stream) => {
                console.log('✅ Remote stream');
                if (remoteVideoRef.current) {
                    remoteVideoRef.current.srcObject = stream;
                    setHasRemoteVideo(true);
                }
            },
            onCallEnded: () => {
                console.log('📴 Call ended');
                handleClose();
            },
            onError: (error) => {
                console.error('❌ Error:', error);
                antMessage.error(error);
            },
            onStateChange: (state) => {
                console.log('🔄 State:', state);
                if (state === 'connected') {
                    setCallState('connected');
                }
            }
        });
    }, [manager, socket]);

    // Auto-accept incoming
    useEffect(() => {
        if (incomingCall && !hasAutoAcceptedRef.current && manager) {
            hasAutoAcceptedRef.current = true;
            handleAcceptIncomingCall();
        }
    }, [incomingCall, manager]);

    // Auto-start outgoing
    useEffect(() => {
        if (visible && !incomingCall && callState === 'idle' && targetUser?.id && manager) {
            handleStartCall();
        }
    }, [visible, callState, targetUser, incomingCall, manager]);

    // Timer
    useEffect(() => {
        if (callState === 'connected') {
            callTimerRef.current = setInterval(() => {
                setCallDuration(prev => prev + 1);
            }, 1000);
        }
        return () => {
            if (callTimerRef.current) {
                clearInterval(callTimerRef.current);
            }
        };
    }, [callState]);

    // Dragging logic
    useEffect(() => {
        const handleMouseMove = (e) => {
            if (isDragging) {
                const containerRect = pipRef.current?.parentElement?.getBoundingClientRect();
                if (!containerRect) return;

                const newRight = containerRect.width - (e.clientX - containerRect.left) - dragOffset.x;
                const newBottom = containerRect.height - (e.clientY - containerRect.top) - dragOffset.y;

                // Keep within bounds
                const maxRight = containerRect.width - pipSize.width - 10;
                const maxBottom = containerRect.height - pipSize.height - 100; // Account for controls

                setPipPosition({
                    right: Math.max(10, Math.min(newRight, maxRight)),
                    bottom: Math.max(100, Math.min(newBottom, maxBottom))
                });
            }
            
            if (isResizing) {
                const deltaX = e.clientX - resizeStart.x;
                // const deltaY = e.clientY - resizeStart.y;
                
                // Maintain 4:3 aspect ratio
                const newWidth = Math.max(150, Math.min(400, resizeStart.width + deltaX));
                const newHeight = (newWidth * 3) / 4;
                
                setPipSize({
                    width: newWidth,
                    height: newHeight
                });
            }
        };

        const handleMouseUp = () => {
            setIsDragging(false);
            setIsResizing(false);
        };

        if (isDragging || isResizing) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, isResizing, dragOffset, resizeStart, pipSize]);

    const handlePipMouseDown = (e) => {
        if (e.target.classList.contains('resize-handle')) return;
        
        const rect = pipRef.current.getBoundingClientRect();
        // const containerRect = pipRef.current.parentElement.getBoundingClientRect();
        
        setDragOffset({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        });
        setIsDragging(true);
    };

    const handleResizeMouseDown = (e) => {
        e.stopPropagation();
        
        setResizeStart({
            x: e.clientX,
            y: e.clientY,
            width: pipSize.width,
            height: pipSize.height
        });
        setIsResizing(true);
    };

    const formatDuration = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const handleAcceptIncomingCall = useCallback(async () => {
        if (!incomingCall || !manager || isProcessingRef.current) return;

        isProcessingRef.current = true;
        setCallState('connecting');

        const success = await manager.handleIncomingCall({
            from: incomingCall.from,
            offer: incomingCall.offer
        });
        
        if (success) {
            setCallState('connected');
        } else {
            handleClose();
        }

        setTimeout(() => {
            isProcessingRef.current = false;
        }, 2000);
    }, [incomingCall, manager]);

    const handleStartCall = useCallback(async () => {
        if (!targetUser?.id || !manager || isProcessingRef.current) return;

        isProcessingRef.current = true;
        setCallState('calling');

        const callerInfo = {
            id: currentUser?.id || currentUser?._id,
            username: currentUser?.username,
            displayName: currentUser?.displayName,
            avatar: currentUser?.avatar
        };

        const success = await manager.startCall(targetUser.id, callerInfo);
        
        if (!success) {
            handleClose();
        }

        setTimeout(() => {
            isProcessingRef.current = false;
        }, 2000);
    }, [manager, targetUser, currentUser]);

    const toggleMute = useCallback(() => {
        if (manager) {
            const newState = !isMuted;
            manager.toggleAudio(!newState);
            setIsMuted(newState);
        }
    }, [manager, isMuted]);

    const toggleVideo = useCallback(() => {
        if (manager) {
            const newState = !isVideoOff;
            manager.toggleVideo(!newState);
            setIsVideoOff(newState);
        }
    }, [manager, isVideoOff]);

    const handleEndCall = useCallback(() => {
        if (manager) {
            manager.endCall();
        }
        handleClose();
    }, [manager]);

    const handleClose = useCallback(() => {
        if (manager) {
            manager.cleanup();
        }
        
        if (localVideoRef.current) {
            localVideoRef.current.srcObject = null;
        }
        if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = null;
        }
        
        setCallState('idle');
        setHasLocalVideo(false);
        setHasRemoteVideo(false);
        setIsMuted(false);
        setIsVideoOff(false);
        setCallDuration(0);
        isProcessingRef.current = false;
        hasAutoAcceptedRef.current = false;
        
        onClose();
    }, [manager, onClose]);

    if (!visible) return null;

    return (
        <Modal
            open={visible}
            onCancel={handleClose}
            footer={null}
            width="95%"
            closable={false}
            className="video-call-modal"
            bodyStyle={{ 
                padding: 0, 
                background: '#0a0e1a',
                borderRadius: '16px',
                overflow: 'hidden',
                height: '90vh'
            }}
            style={{ top: 20 }}
            destroyOnClose={true}
            maskClosable={false}
        >
            <div className={`video-call-container ${isFullscreen ? 'fullscreen' : ''}`}>
                {/* Header */}
                <div className="call-header">
                    <div className="call-info">
                        <span className="call-participant">
                            {targetUser?.displayName || targetUser?.username || "Unknown"}
                        </span>
                        <span className="call-duration">
                            {callState === 'connected' && formatDuration(callDuration)}
                            {callState === 'calling' && 'Calling...'}
                            {callState === 'connecting' && 'Connecting...'}
                        </span>
                    </div>
                    
                    <button 
                        className="fullscreen-btn"
                        onClick={() => setIsFullscreen(!isFullscreen)}
                    >
                        {isFullscreen ? <ShrinkOutlined /> : <ExpandOutlined />}
                    </button>
                </div>

                {/* Video Area */}
                <div className="video-area">
                    {/* Remote Video (Main/Background) */}
                    <div className="remote-video-container">
                        {!hasRemoteVideo && (
                            <div className="video-placeholder">
                                <div className="avatar-placeholder">
                                    <img 
                                        src={targetUser?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(targetUser?.displayName || "User")}&background=6366f1&color=fff&size=200`} 
                                        alt={targetUser?.displayName}
                                    />
                                </div>
                                <p>
                                    {callState === 'calling' && 'Ringing...'}
                                    {callState === 'connecting' && 'Connecting...'}
                                    {callState === 'connected' && 'Camera is off'}
                                </p>
                            </div>
                        )}
                        
                        <video
                            ref={remoteVideoRef}
                            autoPlay
                            playsInline
                            className="remote-video"
                            style={{ display: hasRemoteVideo ? 'block' : 'none' }}
                        />
                    </div>

                    {/* Local Video (PIP - Draggable & Resizable) */}
                    {hasLocalVideo && (
                        <div 
                            ref={pipRef}
                            className={`local-video-pip ${isDragging ? 'dragging' : ''} ${isResizing ? 'resizing' : ''}`}
                            style={{
                                position: 'absolute',
                                right: `${pipPosition.right}px`,
                                bottom: `${pipPosition.bottom}px`,
                                width: `${pipSize.width}px`,
                                height: `${pipSize.height}px`,
                                cursor: isDragging ? 'grabbing' : 'grab'
                            }}
                            onMouseDown={handlePipMouseDown}
                        >
                            {isVideoOff && (
                                <div className="video-off-overlay">
                                    <VideoCameraOutlined className="video-off-icon" />
                                </div>
                            )}
                            
                            <video
                                ref={localVideoRef}
                                autoPlay
                                muted
                                playsInline
                                className="local-video mirror"
                            />
                            
                            <div className="pip-label">You</div>
                            
                            {/* Resize handle */}
                            <div 
                                className="resize-handle"
                                onMouseDown={handleResizeMouseDown}
                                title="Drag to resize"
                            >
                                <div className="resize-icon">⇲</div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Controls */}
                <div className="call-controls">
                    <div className="controls-wrapper">
                        <button 
                            className={`control-btn ${isMuted ? 'active' : ''}`}
                            onClick={toggleMute}
                            disabled={!hasLocalVideo}
                            title={isMuted ? "Unmute" : "Mute"}
                        >
                            {isMuted ? <AudioMutedOutlined /> : <AudioOutlined />}
                        </button>

                        <button 
                            className={`control-btn ${isVideoOff ? 'active' : ''}`}
                            onClick={toggleVideo}
                            disabled={!hasLocalVideo}
                            title={isVideoOff ? "Turn on camera" : "Turn off camera"}
                        >
                            <VideoCameraOutlined />
                        </button>

                        <button 
                            className="control-btn end-call-btn"
                            onClick={handleEndCall}
                            title="End call"
                        >
                            <PhoneFilled />
                        </button>
                    </div>
                </div>
            </div>
        </Modal>
    );
}