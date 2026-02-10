import React,{ useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../store/authStore';

export default function ConversationList({ onSelect }) {
    const [convos, setConvos] = useState([]);
    const [search, setSearch] = useState('');
    const [results, setResults] = useState([]);
    const { user } = useAuth();

    // Load existing conversations
    useEffect(() => {
        (async () => {
            const { data } = await api.get('/conversations');
            setConvos(data);
        })();
    }, []);

    // Handle search
    useEffect(() => {
        const delay = setTimeout(async () => {
            if (search.trim()) {
                const { data } = await api.get(`/users?q=${encodeURIComponent(search)}`);
                setResults(data.filter(u => u._id !== user.id)); // exclude self
            } else {
                setResults([]);
            }
        }, 400);
        return () => clearTimeout(delay);
    }, [search]);

    // Start chat when clicking on a search result
    const startChat = async (otherUserId) => {
        const { data: convo } = await api.post('/conversations', {
            participantIds: [user.id, otherUserId],
            type: 'direct'
        });
        setConvos(prev => {
            const exists = prev.find(c => c._id === convo._id);
            return exists ? prev : [convo, ...prev];
        });
        setSearch('');
        setResults([]);
        onSelect(convo);
    };

    return (
        <div style={{ borderRight: '1px solid #ddd', height: '100vh', overflow: 'auto' }}>
            {/* 🔍 Search Bar */}
            <div style={{ padding: 8, borderBottom: '1px solid #eee' }}>
                <input
                    placeholder="Search username..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />
            </div>

            {/* Show search results */}
            {results.length > 0 ? (
                <div style={{ padding: 8 }}>
                    {results.map(u => (
                        <div key={u._id} style={{ padding: '6px 0', cursor: 'pointer' }}
                            onClick={() => startChat(u._id)}>
                            <b>{u.displayName}</b> <span style={{ color: '#888' }}>@{u.username}</span>
                        </div>
                    ))}
                </div>
            ) : (
                // Show previous conversations
                <div>
                    {convos.map(c => (
                        <div key={c._id} style={{ padding: 12, cursor: 'pointer' }} onClick={() => onSelect(c)}>
                            <div style={{ fontWeight: 600 }}>
                                {c.displayTitle || c.title || 'Chat'}
                            </div>

                            <div style={{ fontSize: 12, color: '#666' }}>
                                {c.lastMessage?.text ? c.lastMessage.text : 'No messages yet'}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
