import React, { useEffect, useState, useRef } from 'react';
import { getSocket } from '../socket';
import { useAuth } from '../store/authStore';
import IncomingCallModal from './IncomingCallModal';
import VideoCallModal from './VideoCallModal';
import { message as antMessage } from 'antd';

export default function GlobalCallListener() {
    const [incomingCall, setIncomingCall] = useState(null);
    const [showIncomingModal, setShowIncomingModal] = useState(false);
    const [showVideoModal, setShowVideoModal] = useState(false);
    const { user } = useAuth();
    const socketRef = useRef(null);
    const hasSetupRef = useRef(false);

    // Initialize socket
    useEffect(() => {
        const socket = getSocket();
        socketRef.current = socket;

        console.log("\n" + "=".repeat(60));
        console.log("🔔 GLOBAL CALL LISTENER INITIALIZED");
        console.log("=".repeat(60));
        console.log("User:", user?.displayName || user?.username || "NOT LOGGED IN");
        console.log("User ID:", user?.id || user?._id || "NO ID");
        console.log("Socket exists:", !!socket);
        console.log("Socket connected:", socket?.connected);
        console.log("Socket ID:", socket?.id);
        console.log("=".repeat(60) + "\n");
    }, [user]);

    // Setup call listeners
    useEffect(() => {
        const socket = socketRef.current;

        if (!socket) {
            console.error("❌ GlobalCallListener: No socket available");
            return;
        }

        if (!user) {
            console.error("❌ GlobalCallListener: No user logged in");
            return;
        }

        if (hasSetupRef.current) {
            console.log("⚠️ Listeners already setup, skipping");
            return;
        }

        console.log("\n✅ Setting up call listeners...");
        hasSetupRef.current = true;

        const handleIncomingCall = (data) => {
            console.log("\n" + "🔔".repeat(30));
            console.log("📞📞📞 INCOMING CALL RECEIVED! 📞📞📞");
            console.log("🔔".repeat(30));
            console.log("Data received:", JSON.stringify(data, null, 2));
            console.log("From user ID:", data.from);
            console.log("Caller info:", data.callerInfo);
            console.log("Has offer:", !!data.offer);

            // Show notification
            antMessage.info(`Incoming call from ${data.callerInfo?.displayName || 'Unknown'}`, 3);

            // Set state
            const callData = {
                from: data.from,
                offer: data.offer,
                caller: data.callerInfo || {
                    id: data.from,
                    username: 'Unknown',
                    displayName: 'Unknown User',
                    avatar: null
                }
            };

            console.log("Setting incoming call state:", callData);
            setIncomingCall(callData);
            setShowIncomingModal(true);

            console.log("✅ State updated - modal should appear!");
            console.log("🔔".repeat(30) + "\n");
        };

        const handleCallEnded = (data) => {
            console.log("\n📴 Call ended signal received");
            console.log("Data:", data);
            
            antMessage.info('Call ended');
            
            setIncomingCall(null);
            setShowIncomingModal(false);
            setShowVideoModal(false);

            console.log("✅ Call state reset\n");
        };

        const handleCallError = (data) => {
            console.error("\n❌ Call error received:", data);
            antMessage.error(data.message || 'Call failed');
        };

        // Register listeners
        console.log("📡 Registering socket listeners...");
        socket.on('call:incoming', handleIncomingCall);
        socket.on('call:ended', handleCallEnded);
        socket.on('call:error', handleCallError);

        console.log("✅ Listeners registered:");
        console.log("  - call:incoming");
        console.log("  - call:ended");
        console.log("  - call:error");

        // Test socket is working
        socket.emit('ping', { test: true });
        console.log("📤 Sent ping to test socket\n");

        return () => {
            console.log("\n🔕 Removing call listeners");
            socket.off('call:incoming', handleIncomingCall);
            socket.off('call:ended', handleCallEnded);
            socket.off('call:error', handleCallError);
            hasSetupRef.current = false;
        };
    }, [user]);

    const handleAcceptCall = () => {
        console.log("\n✅ USER ACCEPTED CALL");
        console.log("Caller:", incomingCall?.caller?.displayName);
        
        setShowIncomingModal(false);
        setShowVideoModal(true);
        
        console.log("✅ Transitioning to video modal\n");
    };

    const handleRejectCall = () => {
        console.log("\n❌ USER REJECTED CALL");
        console.log("Caller:", incomingCall?.caller?.displayName);
        
        const socket = socketRef.current;
        if (socket && incomingCall) {
            console.log("📤 Sending call:end to:", incomingCall.from);
            socket.emit('call:end', { to: incomingCall.from });
        }

        setIncomingCall(null);
        setShowIncomingModal(false);
        
        antMessage.info('Call rejected');
        console.log("✅ Call rejected\n");
    };

    const handleVideoModalClose = () => {
        console.log("\n🔚 VIDEO MODAL CLOSED");
        
        const socket = socketRef.current;
        if (socket && incomingCall) {
            console.log("📤 Sending call:end to:", incomingCall.from);
            socket.emit('call:end', { to: incomingCall.from });
        }

        setShowVideoModal(false);
        setIncomingCall(null);
        
        console.log("✅ Video modal closed\n");
    };

    // Debug logging
    useEffect(() => {
        console.log("\n📊 GLOBAL CALL LISTENER STATE:");
        console.log("Has incoming call:", !!incomingCall);
        console.log("Show incoming modal:", showIncomingModal);
        console.log("Show video modal:", showVideoModal);
        if (incomingCall) {
            console.log("Caller:", incomingCall.caller?.displayName);
        }
        console.log("");
    }, [incomingCall, showIncomingModal, showVideoModal]);

    return (
        <>
            {/* Debug Overlay */}
            <div style={{
                position: 'fixed',
                top: 100,
                right: 10,
                background: 'rgba(0, 0, 0, 0.9)',
                color: '#00ff00',
                padding: '12px',
                borderRadius: '8px',
                fontSize: '12px',
                fontFamily: 'monospace',
                zIndex: 999999,
                border: '2px solid #00ff00',
                minWidth: '200px'
            }}>
                <div style={{ fontWeight: 'bold', marginBottom: '8px', color: '#ffff00' }}>
                    🐛 DEBUG INFO
                </div>
                <div>Socket: {socketRef.current?.connected ? '🟢 Connected' : '🔴 Disconnected'}</div>
                <div>Socket ID: {socketRef.current?.id?.substring(0, 8) || 'N/A'}</div>
                <div>User: {user ? '✅ ' + (user.displayName || user.username) : '❌ No user'}</div>
                <div>User ID: {user?.id || user?._id || 'N/A'}</div>
                <div style={{ marginTop: '8px', borderTop: '1px solid #00ff00', paddingTop: '8px' }}>
                    <div>Incoming Call: {incomingCall ? '✅ YES' : '❌ NO'}</div>
                    {incomingCall && (
                        <div style={{ marginLeft: '10px', fontSize: '11px' }}>
                            From: {incomingCall.caller?.displayName}
                        </div>
                    )}
                    <div>Incoming Modal: {showIncomingModal ? '✅ VISIBLE' : '❌ HIDDEN'}</div>
                    <div>Video Modal: {showVideoModal ? '✅ VISIBLE' : '❌ HIDDEN'}</div>
                </div>
            </div>

            {/* Incoming Call Modal */}
            {showIncomingModal && incomingCall ? (
                <IncomingCallModal
                    visible={showIncomingModal}
                    callerInfo={incomingCall.caller}
                    onAccept={handleAcceptCall}
                    onReject={handleRejectCall}
                />
            ) : null}

            {/* Video Call Modal */}
            {showVideoModal && incomingCall ? (
                <VideoCallModal
                    visible={showVideoModal}
                    onClose={handleVideoModalClose}
                    currentUser={user}
                    targetUser={incomingCall.caller}
                    socket={socketRef.current}
                    incomingCall={{
                        from: incomingCall.from,
                        offer: incomingCall.offer
                    }}
                />
            ) : null}
        </>
    );
}