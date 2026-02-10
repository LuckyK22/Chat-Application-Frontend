import { Form, Input, Button, Checkbox, message } from "antd";
import React,{ useState } from "react";
import { api } from "../api";
import { useAuth } from "../store/authStore";

export default function Login() {
    const loginAuth = useAuth((state) => state.login);
    const [loading, setLoading] = useState(false);

    const onFinish = async (values) => {
        setLoading(true);
        try {
            const { data } = await api.post("/auth/login", {
                username: values.email, // backend uses username
                password: values.password,
            });
            loginAuth(data);
            message.success("Login successful!");
        } catch (err) {
            message.error(err?.response?.data?.error || "Login failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex justify-center items-center min-h-screen min-w-screen overflow-hidden">
            <div className="bg-gray-200 rounded-3xl shadow-2xl py-10 px-8 w-[400px] md:w-[480px] ">
                <h3 className="text-[2rem]! font-extrabold text-center text-black">
                    Sign In
                </h3>

                <p className="mb-6 text-gray-400 text-center">
                    Enter your email and password
                </p>

                <Form layout="vertical" onFinish={onFinish}>
                    <Form.Item
                        label={<span>Email*</span>}
                        name="email"
                        rules={[{ required: true, message: "Please input your email!" }]}
                    >
                        <Input
                            size="large"
                            placeholder="example@mail.com"
                            className="py-2 px-3 rounded-xl bg-gray-800 border-none placeholder-gray-400 focus:bg-gray-700"
                        />
                    </Form.Item>

                    <Form.Item
                        label={<span>Password*</span>}
                        name="password"
                        rules={[{ required: true, message: "Please input your password!" }]}
                    >
                        <Input.Password
                            size="large"
                            placeholder="Enter your password"
                            className="py-2 px-3 rounded-xl bg-gray-800 border-none placeholder-gray-400 focus:bg-gray-700"
                        />
                    </Form.Item>

                    <Form.Item>
                        <Button
                            type="primary"
                            size="large"
                            htmlType="submit"
                            loading={loading}
                            className="w-full rounded-2xl py-5 font-semibold bg-purple-blue-500 hover:bg-purple-blue-600"
                        >
                            Sign In
                        </Button>
                    </Form.Item>
                </Form>

                <p className="text-sm text-gray-400 text-center">
                    Not registered yet?{" "}
                    <a
                        href="/register"
                        className="font-bold text-purple-blue-400 hover:text-purple-blue-500"
                    >
                        Create an Account
                    </a>
                </p>
            </div>
        </div>
    );
}
