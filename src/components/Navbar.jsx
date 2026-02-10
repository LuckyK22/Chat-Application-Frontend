import React from "react";
import { MenuOutlined, UserOutlined, LogoutOutlined } from "@ant-design/icons";
import { Dropdown } from "antd";
// import placeholder from "../assets/placeholder.jpg";
// import { useAuth } from "../store/authStore";

export default function Navbar({ onToggleSidebar }) {
    // const { logout, user } = useAuth(); // Assuming your authStore has a logout method

    // Logout handler
   

    // Dropdown menu items
    return (
        <nav className="fixed top-0 z-40 bg-[#1e293b]">
            <div className="py-3 flex items-center justify-between">
                {/* Left section */}
                <div className="flex items-center">
                    {/* Hamburger for mobile */}
                    <button
                        onClick={onToggleSidebar}
                        className="inline-flex items-center p-2 text-gray-400 rounded-lg sm:hidden hover:bg-gray-700 focus:outline-none"
                    >
                        <MenuOutlined className="text-xl" />
                    </button>

                    <div className="flex items-center ml-3">
                        <span className="ml-2 text-2xl font-semibold text-white">
                            ChatApp
                        </span>
                    </div>
                </div>

                {/* Right section */}
                {/* <div className="flex items-center space-x-4">
                    <Dropdown
                        menu={{ items: menuItems }}
                        placement="bottomRight"
                        trigger={["click"]}
                        overlayClassName="bg-[#1e293b] rounded-lg shadow-lg border border-gray-700"
                    >
                        <img
                            className="w-9 h-9 rounded-full border border-gray-600 cursor-pointer hover:scale-105 transition-transform duration-200"
                            src={user?.avatar || placeholder}
                            alt="user avatar"
                        />
                    </Dropdown>
                </div> */}
            </div>
        </nav>
    );
}
