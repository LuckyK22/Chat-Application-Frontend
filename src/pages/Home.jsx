import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import { Modal, Input, message } from "antd";
import { SearchOutlined, PlusOutlined } from "@ant-design/icons";
import { api } from "../api";
import { useAuth } from "../store/authStore";

export default function Home() {
    const [selectedConversation, setSelectedConversation] = useState(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [results, setResults] = useState([]);
    const { user } = useAuth();

    // Debounced search
    useEffect(() => {
        const delay = setTimeout(async () => {
            if (search.trim()) {
                try {
                    const res = await api.get(`/users?q=${encodeURIComponent(search)}`);
                    setResults(res.data.filter((u) => u._id !== user.id));
                } catch {
                    message.error("Failed to search users");
                }
            } else {
                setResults([]);
            }
        }, 400);
        return () => clearTimeout(delay);
    }, [search]);

    // Start chat
    const startChat = async (otherUserId) => {
        try {
            const res = await api.post("/conversations", {
                participantIds: [user.id, otherUserId],
                type: "direct",
            });
            setSelectedConversation(res.data);
            setIsModalOpen(false);
            setSearch("");
            setResults([]);
            message.success("Chat started!");
        } catch {
            message.error("Failed to start chat");
        }
    };

    return (
        <div className="h-screen w-screen bg-[#0f172a] text-white relative">
            {/* Navbar */}
            <Navbar onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} />
                

            {/* Sidebar */}
            <Sidebar
                onSelectConversation={setSelectedConversation}
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
                onNewChat={() => setIsModalOpen(true)}
                showNewChatButton={!!selectedConversation}
                activeConversation={selectedConversation}
            />


            {/* Chat area */}
            <main className="sm:ml-64 h-full flex flex-col">
                {selectedConversation ? (
                    <ChatWindow conversation={selectedConversation} />
                ) : (
                    <div className="flex flex-1 justify-center items-center text-gray-400 text-lg">
                        Select or search for a user to start chatting 💬
                    </div>
                )}
            </main>

            {/* Floating Button (only if no chat selected) */}
            {
                console.log("selectedConversation:", selectedConversation)
            }
            {!selectedConversation && (
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-gradient-to-br from-purple-600 to-blue-600 text-white flex items-center justify-center shadow-lg hover:scale-105 transition-transform duration-300"
                >
                    <PlusOutlined className="text-2xl" />
                </button>
            )}

            {/* Modal for New Chat */}
            <Modal
                title={
                    <div className="text-lg font-semibold text-white">Start New Chat</div>
                }
                open={isModalOpen}
                onCancel={() => setIsModalOpen(false)}
                footer={null}
                centered
                bodyStyle={{
                    backgroundColor: "#1e293b",
                    color: "white",
                    borderRadius: "12px",
                    padding: "20px",
                }}
            >
                <Input
                    size="large"
                    prefix={<SearchOutlined className="text-gray-400" />}
                    placeholder="Search user by name..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="mb-4 rounded-xl bg-gray-800 text-white placeholder-gray-400 border-none"
                />

                <div className="max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700">
                    {results.length > 0 ? (
                        results.map((u) => (
                            <div
                                key={u._id}
                                onClick={() => startChat(u._id)}
                                className="flex items-center p-3 rounded-lg hover:bg-gray-700 cursor-pointer transition"
                            >
                                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center font-bold">
                                    {u.displayName?.charAt(0).toUpperCase()}
                                </div>
                                <div className="ml-3">
                                    <h4 className="font-medium text-white">
                                        {u.displayName || "Unknown"}
                                    </h4>
                                    <p className="text-xs text-gray-400">@{u.username}</p>
                                </div>
                            </div>
                        ))
                    ) : search ? (
                        <p className="text-gray-400 text-sm text-center mt-4">
                            No users found
                        </p>
                    ) : (
                        <p className="text-gray-400 text-sm text-center mt-4">
                            Type to search users
                        </p>
                    )}
                </div>
            </Modal>
        </div>
    );
}
