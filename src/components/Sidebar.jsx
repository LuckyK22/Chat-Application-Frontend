import React, { useEffect, useState } from "react";
import { api } from "../api";
import { PlusOutlined, LogoutOutlined } from "@ant-design/icons";
import { useAuth } from "../store/authStore";
import { message } from "antd";

export default function Sidebar({
    onSelectConversation,
    isOpen,
    onClose,
    onNewChat,
    showNewChatButton,
    activeConversation,
}) {
    const [conversations, setConversations] = useState([]);
    const { logout } = useAuth();

    useEffect(() => {
        const fetchConversations = async () => {
            try {
                const res = await api.get("/conversations");
                setConversations(res.data);
            } catch (err) {
                console.error("Error fetching conversations:", err);
            }
        };
        fetchConversations();
    }, []);

    // Logout handler
    const handleLogout = () => {
        logout();
        message.success("Logged out successfully");
    };

    return (
        <aside
            className={`fixed top-0 left-0 z-30 w-64 h-screen pt-20 bg-[#1e293b] border-r border-gray-700 transform transition-transform duration-300
      ${isOpen ? "translate-x-0" : "-translate-x-full"} sm:translate-x-0`}
        >
            {/* Chats Section */}
            <div className="h-[calc(100%-130px)] px-3 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700">

                <ul className="space-y-2 font-medium">
                    {conversations.length > 0 ? (
                        conversations.map((c) => {
                            const isActive = activeConversation?._id === c._id;
                            return (
                                <li key={c._id}>
                                    <button
                                        onClick={() => {
                                            onSelectConversation(c);
                                            onClose();
                                        }}
                                        className={`flex items-center w-full p-3 rounded-lg transition ${isActive
                                            ? "bg-gray-800 border border-purple-600"
                                            : "hover:bg-gray-700"
                                            }`}
                                    >
                                        <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center font-bold text-white">
                                            {c.displayTitle?.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="ml-3 text-left flex flex-col justify-center">
                                            <span
                                                className={`font-medium truncate ${isActive ? "text-purple-400" : "text-gray-100"
                                                    }`}
                                            >
                                                {c.displayTitle || "Unknown"}
                                            </span>
                                            <span className="text-xs text-gray-400 truncate">
                                                {c.lastMessage?.text || "No messages yet"}
                                            </span>
                                        </div>
                                    </button>
                                </li>
                            );
                        })
                    ) : (
                        <li className="text-gray-500 text-sm pl-3">No users found</li>
                    )}
                </ul>
            </div>

            {showNewChatButton && (
                <div className="flex justify-center">
                    <button
                        onClick={onNewChat}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-br from-purple-600 to-blue-600 text-white font-medium shadow-md hover:scale-105 transition-transform duration-300"
                    >
                        <PlusOutlined /> Add New People
                    </button>
                </div>
            )}
            <div className="absolute bottom-0 left-0 w-full bg-[#1e293b] border-t border-gray-700 py-4 flex flex-col items-center space-y-3">
                <button
                    type="link"
                    onClick={handleLogout}
                    className="flex bg-transparent items-center gap-2 px-4 py-2 rounded-xl font-medium shadow-md border border-gray-600 hover:scale-105 transition-transform duration-300"
                >
                    <LogoutOutlined /> Logout
                </button>
            </div>
        </aside>
    );
}
