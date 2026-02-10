import React, { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { getSocket } from "../socket";
import MessageInput from "./MessageInput";
import { useAuth } from "../store/authStore";
import { VideoCameraOutlined } from "@ant-design/icons";
import placeholder from "../assets/placeholder.jpg";
import VideoCallModal from "./VideoCallModal";

export default function ChatWindow({ conversation }) {
    const [messages, setMessages] = useState([]);
    const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
    const listRef = useRef(null);
    const { user } = useAuth();
    const socketRef = useRef(null);

    // Get socket instance
    useEffect(() => {
        socketRef.current = getSocket();
    }, []);

    // ✅ Fetch messages
    useEffect(() => {
        api.get(`/messages/${conversation._id}`).then((res) => {
            setMessages(res.data.items.reverse());
            setTimeout(
                () => listRef.current?.scrollTo(0, listRef.current.scrollHeight),
                100
            );
        });
    }, [conversation._id]);

    // ✅ Listen for new messages
    useEffect(() => {
        const socket = getSocket();
        
        socket.emit("conversation:join", { conversationId: conversation._id });
        
        const handleNew = ({ message }) => {
            if (message.conversationId === conversation._id) {
                setMessages((prev) => [...prev, message]);
                setTimeout(
                    () => listRef.current?.scrollTo(0, listRef.current.scrollHeight),
                    100
                );
            }
        };
        
        socket.on("message:new", handleNew);
        
        return () => {
            socket.off("message:new", handleNew);
        };
    }, [conversation._id]);

    // ✅ Extract correct receiver
    const otherUser = React.useMemo(() => {
        if (!conversation?.participants) return null;
        
        const participant = conversation.participants.find((p) => {
            const participantId = p.userId?._id || p.userId;
            return participantId !== user.id && participantId !== user._id;
        });
        
        if (!participant) return null;
        
        return {
            id: participant.userId?._id || participant.userId,
            username: participant.userId?.username,
            displayName: participant.userId?.displayName,
            avatar: participant.userId?.avatar,
        };
    }, [conversation, user]);

    const handleStartCall = () => {
        if (!otherUser?.id) {
            console.error("❌ No valid user found to call.");
            return;
        }
        console.log("📞 Starting call with:", otherUser);
        setIsVideoModalOpen(true);
    };

    const handleCloseCall = () => {
        console.log("🔚 Closing call modal");
        setIsVideoModalOpen(false);
    };

    return (
        <div className="flex flex-col flex-1">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-3 bg-[#1e293b] border-b border-gray-700">
                <div className="flex items-center">
                    <img
                        src={conversation?.avatar || placeholder}
                        alt={conversation?.displayName || "User"}
                        className="w-10 h-10 rounded-full border border-gray-600"
                    />
                    <span className="ml-3 text-lg font-semibold text-white">
                        {conversation.type === "direct"
                            ? conversation.displayTitle
                            : conversation?.groupName || "Group Chat"}
                    </span>
                </div>

                {conversation.type === "direct" && otherUser?.id && (
                    <button
                        onClick={handleStartCall}
                        className="text-gray-300 hover:text-purple-400 transition-all duration-300 hover:scale-110 active:scale-95"
                        title="Start video call"
                    >
                        <VideoCameraOutlined className="text-2xl" />
                    </button>
                )}
            </div>

            {/* Messages */}
            <div
                ref={listRef}
                className="flex-1 overflow-y-auto p-6 space-y-3 scrollbar-thin scrollbar-thumb-gray-700"
            >
                {messages.map((m) => (
                    <div
                        key={m._id}
                        className={`flex ${(m.senderId?._id || m.senderId) === user._id ||
                                (m.senderId?._id || m.senderId) === user.id
                                ? "justify-end"
                                : "justify-start"
                            }`}
                    >
                        <div
                            className={`max-w-[75%] px-4 py-2 rounded-2xl ${(m.senderId?._id || m.senderId) === user._id ||
                                    (m.senderId?._id || m.senderId) === user.id
                                    ? "bg-gradient-to-br from-purple-600 to-blue-500 text-white rounded-br-none"
                                    : "bg-gray-700 text-gray-100 rounded-bl-none"
                                }`}
                        >
                            <p className="break-words">{m.text}</p>
                        </div>
                    </div>
                ))}
            </div>

            <MessageInput conversationId={conversation._id} />

            {/* Video Call Modal - Only render when needed */}
            {isVideoModalOpen && otherUser?.id && socketRef.current && (
                <VideoCallModal
                    visible={isVideoModalOpen}
                    onClose={handleCloseCall}
                    currentUser={user}
                    targetUser={otherUser}
                    socket={socketRef.current}
                />
            )}
        </div>
    );
}