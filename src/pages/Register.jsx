import { Form, Input, Button, message } from "antd";
import React, { useState } from "react";
import { api } from "../api";
import { useAuth } from "../store/authStore";

export default function Register() {
    const loginAuth = useAuth((state) => state.login);
    const [loading, setLoading] = useState(false);

    const onFinish = async (values) => {
        setLoading(true);
        try {
            const { data } = await api.post("/auth/register", {
                username: values.email, // using email as username
                displayName: values.displayName,
                password: values.password,
            });
            loginAuth(data);
            message.success("Account created successfully!");
        } catch (err) {
            message.error(err?.response?.data?.error || "Registration failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex justify-center items-center min-h-screen min-w-screen">
            <div className="bg-gray-200 rounded-3xl shadow-xl py-10 px-8 w-[400px] md:w-[480px]">
                <h3 className="text-[2rem]! font-extrabold text-center text-black">
                    Create Account
                </h3>
                <p className="mb-6 text-gray-600 text-center">
                    Fill in your details to get started
                </p>

                <Form layout="vertical" onFinish={onFinish}>
                    <Form.Item
                        label={<span>Display Name*</span>}
                        name="displayName"
                        rules={[{ required: true, message: "Please enter your name!" }]}
                    >
                        <Input
                            size="large"
                            placeholder="abcd"
                            className="py-2 px-3 rounded-xl bg-gray-100 border-none focus:bg-gray-200"
                        />
                    </Form.Item>

                    <Form.Item
                        label={<span>Email*</span>}
                        name="email"
                        rules={[{ required: true, message: "Please enter your email!" }]}
                    >
                        <Input
                            size="large"
                            type="email"
                            placeholder="example@gmail.com"
                            className="py-2 px-3 rounded-xl bg-gray-100 border-none focus:bg-gray-200"
                        />
                    </Form.Item>

                    <Form.Item
                        label={<span>Password*</span>}
                        name="password"
                        rules={[{ required: true, message: "Please enter a password!" }]}
                    >
                        <Input.Password
                            size="large"
                            placeholder="Enter a password"
                            className="py-2 px-3 rounded-xl bg-gray-100 border-none focus:bg-gray-200"
                        />
                    </Form.Item>

                    <Form.Item>
                        <Button
                        size="large"
                            type="primary"
                            htmlType="submit"
                            loading={loading}
                            className="w-full rounded-2xl py-5 font-semibold bg-purple-b text-blacklue-500 hover:bg-purple-blue-600"
                        >
                            Sign Up
                        </Button>
                    </Form.Item>
                </Form>

                <p className="text-sm text-gray-700 text-center">
                    Already have an account?{" "}
                    <a
                        href="/login"
                        className="font-bold text-purple-blue-500 hover:text-purple-blue-600"
                    >
                        Sign In
                    </a>
                </p>
            </div>
        </div>
    );
}
