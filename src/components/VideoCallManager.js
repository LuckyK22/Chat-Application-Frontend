import { useRef, useCallback } from 'react';

class VideoCallManager {
    constructor() {
        this.peerConnection = null;
        this.localStream = null;
        this.socket = null;
        this.remoteUserId = null;
        this.isInitialized = false;
        this.pendingIceCandidates = [];
        
        this.config = {
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' },
                { urls: 'stun:stun2.l.google.com:19302' },
            ],
        };
        
        this.callbacks = {
            onLocalStream: null,
            onRemoteStream: null,
            onCallEnded: null,
            onError: null,
            onStateChange: null,
        };
    }

    setCallbacks(callbacks) {
        this.callbacks = { ...this.callbacks, ...callbacks };
    }

    setSocket(socket) {
        this.socket = socket;
        this.setupSocketListeners();
    }

    setupSocketListeners() {
        if (!this.socket) return;

        // Remove existing listeners to prevent duplicates
        this.socket.off('call:incoming');
        this.socket.off('call:answered');
        this.socket.off('call:ice-candidate');
        this.socket.off('call:ended');

        this.socket.on('call:incoming', this.handleIncomingCall.bind(this));
        this.socket.on('call:answered', this.handleCallAnswered.bind(this));
        this.socket.on('call:ice-candidate', this.handleIceCandidate.bind(this));
        this.socket.on('call:ended', this.handleCallEnded.bind(this));
    }

    async getLocalStream() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    facingMode: 'user'
                },
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });

            this.localStream = stream;
            
            if (this.callbacks.onLocalStream) {
                this.callbacks.onLocalStream(stream);
            }

            return stream;
        } catch (error) {
            console.error('❌ Error getting local stream:', error);
            const errorMsg = error.name === 'NotAllowedError' 
                ? 'Camera/microphone permission denied' 
                : error.name === 'NotFoundError'
                ? 'No camera or microphone found'
                : 'Could not access media devices';
            
            if (this.callbacks.onError) {
                this.callbacks.onError(errorMsg);
            }
            throw error;
        }
    }

    createPeerConnection() {
        if (this.peerConnection) {
            this.peerConnection.close();
        }

        this.peerConnection = new RTCPeerConnection(this.config);

        // Add local stream tracks
        if (this.localStream) {
            this.localStream.getTracks().forEach(track => {
                this.peerConnection.addTrack(track, this.localStream);
            });
        }

        // Handle ICE candidates
        this.peerConnection.onicecandidate = (event) => {
            if (event.candidate && this.socket && this.remoteUserId) {
                console.log('🧊 Sending ICE candidate');
                this.socket.emit('call:ice-candidate', {
                    to: this.remoteUserId,
                    candidate: event.candidate
                });
            }
        };

        // Handle remote stream
        this.peerConnection.ontrack = (event) => {
            console.log('📺 Received remote track:', event.track.kind);
            if (event.streams && event.streams[0]) {
                if (this.callbacks.onRemoteStream) {
                    this.callbacks.onRemoteStream(event.streams[0]);
                }
            }
        };

        // Connection state monitoring
        this.peerConnection.onconnectionstatechange = () => {
            console.log('🔗 Connection state:', this.peerConnection.connectionState);
            
            if (this.callbacks.onStateChange) {
                this.callbacks.onStateChange(this.peerConnection.connectionState);
            }

            if (this.peerConnection.connectionState === 'failed' || 
                this.peerConnection.connectionState === 'disconnected') {
                if (this.callbacks.onError) {
                    this.callbacks.onError('Connection failed');
                }
            }
        };

        this.peerConnection.oniceconnectionstatechange = () => {
            console.log('🧊 ICE connection state:', this.peerConnection.iceConnectionState);
        };

        this.isInitialized = true;
    }

    async startCall(userId, callerInfo = null) {
        try {
            console.log('📞 Starting call to:', userId);
            this.remoteUserId = userId;

            // Get local stream first
            await this.getLocalStream();
            
            // Create peer connection
            this.createPeerConnection();

            // Create and send offer
            const offer = await this.peerConnection.createOffer({
                offerToReceiveAudio: true,
                offerToReceiveVideo: true
            });
            
            await this.peerConnection.setLocalDescription(offer);

            console.log('📤 Sending offer to:', userId);
            this.socket.emit('call:user', {
                to: userId,
                offer: this.peerConnection.localDescription,
                callerInfo: callerInfo  // Send caller information
            });

            return true;
        } catch (error) {
            console.error('❌ Error starting call:', error);
            if (this.callbacks.onError) {
                this.callbacks.onError('Failed to start call');
            }
            this.cleanup();
            return false;
        }
    }

    async handleIncomingCall({ from, offer }) {
        try {
            console.log('📞 Incoming call from:', from);
            this.remoteUserId = from;

            // Get local stream
            await this.getLocalStream();
            
            // Create peer connection
            this.createPeerConnection();

            // Set remote description
            await this.peerConnection.setRemoteDescription(new RTCSessionDescription(offer));

            // Process pending ICE candidates
            for (const candidate of this.pendingIceCandidates) {
                await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
            }
            this.pendingIceCandidates = [];

            // Create answer
            const answer = await this.peerConnection.createAnswer();
            await this.peerConnection.setLocalDescription(answer);

            // Send answer
            console.log('📤 Sending answer to:', from);
            this.socket.emit('call:answer', {
                to: from,
                answer: this.peerConnection.localDescription
            });

            return true;
        } catch (error) {
            console.error('❌ Error handling incoming call:', error);
            if (this.callbacks.onError) {
                this.callbacks.onError('Failed to answer call');
            }
            this.cleanup();
            return false;
        }
    }

    async handleCallAnswered({ answer }) {
        try {
            console.log('✅ Call answered');
            if (!this.peerConnection) {
                console.error('❌ No peer connection');
                return;
            }

            await this.peerConnection.setRemoteDescription(new RTCSessionDescription(answer));

            // Process pending ICE candidates
            for (const candidate of this.pendingIceCandidates) {
                await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
            }
            this.pendingIceCandidates = [];

        } catch (error) {
            console.error('❌ Error handling answer:', error);
            if (this.callbacks.onError) {
                this.callbacks.onError('Failed to establish connection');
            }
        }
    }

    async handleIceCandidate({ candidate }) {
        try {
            if (!candidate) return;

            console.log('🧊 Received ICE candidate');

            if (this.peerConnection && this.peerConnection.remoteDescription) {
                await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
            } else {
                // Store for later if remote description not set yet
                this.pendingIceCandidates.push(candidate);
            }
        } catch (error) {
            console.error('❌ Error adding ICE candidate:', error);
        }
    }

    handleCallEnded() {
        console.log('📴 Call ended by remote');
        if (this.callbacks.onCallEnded) {
            this.callbacks.onCallEnded();
        }
        this.cleanup();
    }

    endCall() {
        console.log('📴 Ending call');
        if (this.socket && this.remoteUserId) {
            this.socket.emit('call:end', { to: this.remoteUserId });
        }
        this.cleanup();
    }

    toggleAudio(enabled) {
        if (this.localStream) {
            const audioTrack = this.localStream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = enabled;
                return true;
            }
        }
        return false;
    }

    toggleVideo(enabled) {
        if (this.localStream) {
            const videoTrack = this.localStream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.enabled = enabled;
                return true;
            }
        }
        return false;
    }

    cleanup() {
        console.log('🧹 Cleaning up call manager');

        // Stop local stream
        if (this.localStream) {
            this.localStream.getTracks().forEach(track => {
                track.stop();
                console.log('⏹️ Stopped track:', track.kind);
            });
            this.localStream = null;
        }

        // Close peer connection
        if (this.peerConnection) {
            this.peerConnection.close();
            this.peerConnection = null;
        }

        this.isInitialized = false;
        this.remoteUserId = null;
        this.pendingIceCandidates = [];
    }

    destroy() {
        this.cleanup();
        
        // Remove socket listeners
        if (this.socket) {
            this.socket.off('call:incoming');
            this.socket.off('call:answered');
            this.socket.off('call:ice-candidate');
            this.socket.off('call:ended');
        }
        
        this.socket = null;
        this.callbacks = {};
    }
}

// Hook for using VideoCallManager
export const useVideoCall = () => {
    const managerRef = useRef(null);

    if (!managerRef.current) {
        managerRef.current = new VideoCallManager();
    }

    const destroy = useCallback(() => {
        if (managerRef.current) {
            managerRef.current.destroy();
            managerRef.current = null;
        }
    }, []);

    return {
        manager: managerRef.current,
        destroy
    };
};

export default VideoCallManager;