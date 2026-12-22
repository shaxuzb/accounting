import InputPassword from "@/components/fields/InputPassword";
import InputText from "@/components/fields/InputText";
import { useState } from "react";
import { AxiosError } from "axios";
import { Button, Checkbox, Form, Input } from "antd";
import { useFormik } from "formik";
import logo1 from "@/assets/images/logo/logo1.svg";
import loginP from "@/assets/loginP.webp";
import { createAuthSchema } from "../../types/auth";
import { authService, type LoginPayload } from "@/services/authService";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { login } from "@/store/features/authSlice";
import { setLang } from "@/store/features/langSlice";
import { useNavigate } from "react-router";
import toast from "react-hot-toast";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { useTranslation } from "react-i18next";

function Login() {
  const { i18n, t } = useTranslation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const loading = useAppSelector((s) => s.auth.loading);
  const [needsCode, setNeedsCode] = useState(false);

  const formik = useFormik<LoginPayload>({
    initialValues: { userName: "", password: "", code: "" },
    validationSchema: createAuthSchema(t),
    onSubmit: async (values) => {
      // dispatch(setIsLoading(true));
      try {
        const response = await authService.login({
          userName: values.userName,
          password: values.password,
          code: needsCode ? values.code?.trim() : undefined,
        });
        if (response.data.user.permissions.length === 0) {
          return toast.error(t("auth.noPermissions"));
        }
        dispatch(login(response.data));
        // the user's own language opens the screens; the flag in the navbar still switches
        // it for the session, and the next sign-in starts from the user's language again
        const userLang = response.data.user.languageCode;
        if (userLang === "uz" || userLang === "ru" || userLang === "en") {
          dispatch(setLang(userLang));
          await i18n.changeLanguage(userLang);
        }
        navigate("/main", { replace: true });
        toast.success(t("auth.loginSuccess"));
      } catch (error) {
        if (!needsCode && error instanceof AxiosError && error.response?.data?.title === "Auth.TwoFactorRequired") {
          setNeedsCode(true);
          return;
        }
        errorHandlers(error);
      }
    },
  });

  return (
    <div className="min-h-dvh w-full bg-[#f5f5f5] flex items-center justify-center p-3 sm:p-4">
      <div className="w-full lg:h-[calc(100dvh-2rem)] flex flex-col lg:flex-row rounded-2xl shadow-2xl overflow-hidden shadow-[#828487] bg-white">
        <div className="w-full lg:w-[38%] min-width:30rem flex flex-col px-6 py-6 sm:px-10 sm:py-8">
          <div className="flex flex-col flex-1 justify-center max-w-90 mx-auto w-full">
            <div className="flex items-center mb-8">
              <img
                src={logo1}
                alt="Accounting"
                className="brand-logo h-13 w-auto items-center object-contain object-left"
              />
              {/* <div className="w-11 h-11 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-blue-200">
                HK
              </div> */}
              {/* <div>
                <h1 className="text-xl font-bold text-gray-900 leading-none">
                  HisobKitob
                </h1>
                <p className="text-[11px] text-blue-600 font-semibold mt-0.5 tracking-wider">
                  {t("auth.systemName")}
                </p>
              </div> */}
            </div>

            <div className="mb-7">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                {t("auth.welcome")}
              </h2>
              <p className="text-sm text-gray-400 leading-relaxed">
                {t("auth.subtitle")}
              </p>
            </div>

            <Form layout="vertical" onFinish={formik.handleSubmit}>
              {needsCode ? (
                <>
                  <p className="mb-4 text-sm text-gray-500">{t("twoFactor.loginHint")}</p>
                  <Form.Item label={t("twoFactor.code")}>
                    <Input
                      value={formik.values.code}
                      onChange={(event) => void formik.setFieldValue("code", event.target.value)}
                      size="large"
                      autoFocus
                      autoComplete="one-time-code"
                    />
                  </Form.Item>
                </>
              ) : (
                <>
              <InputText
                fieldName="userName"
                formik={formik}
                label="auth.userName"
              />
              <InputPassword
                formik={formik}
                fieldName="password"
                label="auth.password"
              />
                </>
              )}

              <div className="flex items-center justify-between py-3">
                {needsCode ? (
                  <button
                    type="button"
                    className="text-xs font-semibold text-blue-600 hover:underline"
                    onClick={() => {
                      setNeedsCode(false);
                      void formik.setFieldValue("code", "");
                    }}
                  >
                    ← {t("twoFactor.back")}
                  </button>
                ) : (
                <Checkbox className="text-xs font-medium text-gray-500">
                  {t("auth.rememberMe")}
                </Checkbox>
                )}
                <a
                  href="#"
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  {t("auth.forgotPassword")}
                </a>
              </div>

              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={loading || formik.isSubmitting}
                className="h-12 rounded-xl bg-blue-600! hover:bg-blue-700! font-semibold text-base"
              >
                {t("auth.login")} →
              </Button>
            </Form>
          </div>

          <div className="border-t border-gray-100 pt-5 max-w-90 mx-auto w-full">
            <p className="text-center text-[11px] text-gray-400 mb-3">
              {t("auth.copyright")}
            </p>
            <div className="flex justify-center gap-5 items-center text-[11px] font-semibold text-gray-400">
              <span
                className="hover:text-blue-600 cursor-pointer transition-all"
                onClick={() => {
                  dispatch(setLang("uz"));
                  i18n.changeLanguage("uz");
                }}
              >
                {t("profile.languages.uz")}
              </span>
              <span
                className="hover:text-blue-600 cursor-pointer transition-all"
                onClick={() => {
                  dispatch(setLang("ru"));
                  i18n.changeLanguage("ru");
                }}
              >
                {t("profile.languages.ru")}
              </span>
              <span
                className="hover:text-blue-600 cursor-pointer transition-all"
                onClick={() => {
                  dispatch(setLang("en"));
                  i18n.changeLanguage("en");
                }}
              >
                {t("profile.languages.en")}
              </span>
            </div>
          </div>
        </div>
        <div className="hidden lg:block flex-1 h-full relative overflow-hidden">
          {/* Rasm faqat lg dan katta ekranlarda ko'rinadi; lazy bo'lsa kichik
              ekranlarda umuman yuklanmaydi. */}
          <img
            src={loginP}
            alt="Accounting illustration"
            loading="lazy"
            decoding="async"
            width={1323}
            height={1189}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />

          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(135deg, rgba(219,234,254,0.25) 0%, rgba(191,219,254,0.15) 100%)",
            }}
          />
          <div className="absolute bottom-0 left-0 right-0 z-10 px-10 pb-7">
            <div className="grid grid-cols-3 gap-5">
              <div className="flex flex-col gap-2">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-blue-600 shadow-sm">
                  <svg
                    width="20"
                    height="20"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0"
                    />
                  </svg>
                </div>
                <div>
                  <h4 className="font-bold text-gray-800 text-[13px] mb-1">
                    {t("auth.features.convenient.title")}
                  </h4>
                  <p className="text-[11px] text-gray-600 leading-relaxed">
                    {t("auth.features.convenient.description")}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-blue-600 shadow-sm">
                  <svg
                    width="20"
                    height="20"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                  </svg>
                </div>
                <div>
                  <h4 className="font-bold text-gray-800 text-[13px] mb-1">
                    {t("auth.features.secure.title")}
                  </h4>
                  <p className="text-[11px] text-gray-600 leading-relaxed">
                    {t("auth.features.secure.description")}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-blue-600 shadow-sm">
                  <svg
                    width="20"
                    height="20"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                    />
                  </svg>
                </div>
                <div>
                  <h4 className="font-bold text-gray-800 text-[13px] mb-1">
                    {t("auth.features.allInOne.title")}
                  </h4>
                  <p className="text-[11px] text-gray-600 leading-relaxed">
                    {t("auth.features.allInOne.description")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
