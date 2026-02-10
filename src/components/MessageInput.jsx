import { Button, Input } from "antd";
import { SendOutlined } from "@ant-design/icons";
import React,{ useState } from "react";
import { getSocket } from "../socket";

export default function MessageInput({ conversationId }) {
    const [text, setText] = useState("");

    const send = () => {
        if (!text.trim()) return;
        const socket = getSocket();
        socket.emit("message:send", {
            clientMsgId: crypto.randomUUID(),
            conversationId,
            text,
        });
        setText("");
    };

    return (
        <div className="p-4 border-t border-gray-700 flex items-center">
            <div className="mr-4 w-full">
            <Input
                value={text}
                size="large"
                onChange={(e) => setText(e.target.value)}
                onPressEnter={send}
                placeholder="Type a message..."
              className="flex-1 bg-[#0f172a] text-gray-200 rounded-lg px-4 py-2 outline-none border border-gray-600 focus:border-purple-500"
            />
            </div>
            <button
                onClick={send}
                className="p-3 bg-gradient-to-br from-purple-600 to-blue-600 text-white flex items-center justify-center shadow-lg hover:scale-105 duration-300 rounded-full transition"
            >
                <SendOutlined className="text-white text-lg" />
            </button>
        </div>
    );
}
