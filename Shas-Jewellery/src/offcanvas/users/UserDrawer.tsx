import React from "react";
import Offcanvas from "../../components/Offcanvas";
import { Role, User } from "../../utils/user";
import Switch from "../../components/Switch";
import { ErrorMessage, Field, Formik, Form } from "formik";
import * as Yup from "yup";

type UserForm = Omit<User, "id"> & { id?: string; password?: string };

interface UserDrawerProps {
  open: boolean;
  onClose: () => void;
  onSave: (u: User) => void;
  roles: Role[];
  initialUser: User | null;
}
const inputCls =
  'w-full border border-[#ECE2D2] bg-[#FBF6ED] rounded-[10px] px-[14px] py-[10px] text-[14px] text-[#3B2F28] outline-none box-border focus:border-[#CF8F42] focus:ring-1 focus:ring-[#CF8F42] transition';
const UserSchema = Yup.object().shape({
  name: Yup.string().min(2).required("Username is required"),
  mobile: Yup.string()
    .matches(/^\+?[0-9 ]{10,15}$/, "Invalid mobile number")
    .required("Mobile number is required"),
  email: Yup.string().email("Invalid email").required("Email is required"),
  role: Yup.string().required("Role is required"),
  active: Yup.boolean(),
  password: Yup.string().test(
    "len",
    "Password must be at least 6 characters",
    (val) => !val || val.length >= 6
  ),
});
const UserDrawer: React.FC<UserDrawerProps> = ({
  open,
  onClose,
  onSave,
  roles,
  initialUser,
}) => {
  const initialValues: UserForm = {
    name: initialUser?.name ?? "",
    mobile: initialUser?.mobile ?? "",
    email: initialUser?.email ?? "",
    role: initialUser?.role ?? roles[0]?.name ?? "",
    active: initialUser?.active ?? true,
    password: "",
  };
    
 
 return (
    <Offcanvas
      isOpen={open}
      onClose={onClose}
      width={420}
      header={
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>
              {initialUser ? "Edit member" : "New member"}
            </div>
            <div style={{ fontSize: 20, fontWeight: 600 }}>
              {initialUser ? initialUser.name : "Add user"}
            </div>
          </div>

          <button onClick={onClose}>✕</button>
        </div>
      }
        footer={
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
              <button type="button" onClick={onClose}>
                Cancel
              </button>

              <button
                type="submit"
                form="user-form"
                style={{
                  padding: "8px 14px",
                  background: "#d4af37",
                  color: "#fff",
                  borderRadius: 6,
                }}
              >
                {initialUser ? "Save changes" : "Add user"}
              </button>
            </div>
        }
    >
      <Formik
        enableReinitialize
        initialValues={initialValues}
        validationSchema={UserSchema}
        onSubmit={(values) => {
          onSave({
            ...values,
            id: initialUser?.id ?? `u${Date.now()}`,
          });
          onClose();
        }}
      >
        {({ values, setFieldValue }) => (
          <Form id="user-form" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* NAME */}
            <div>
              <label>Username</label>
              <Field name="name" className={inputCls} />
              <ErrorMessage name="name" component="div" className='text-red-600 text-xs' />
            </div>

            {/* MOBILE */}
            <div>
              <label>Mobile number</label>
              <Field name="mobile" className={inputCls} />
              <ErrorMessage name="mobile" component="div" className='text-red-600 text-xs' />
            </div>

            {/* EMAIL */}
            <div>
              <label>Email address</label>
              <Field name="email" className={inputCls} />
              <ErrorMessage name="email" component="div" className='text-red-600 text-xs' />
            </div>

            {/* ROLE */}
            <div>
              <label>Role</label>
              <Field as="select" name="role" className={inputCls}>
                {roles.map((r) => (
                  <option key={r.id} value={r.name}>
                    {r.name}
                  </option>
                ))}
              </Field>
            </div>

            {/* ACTIVE SWITCH */}
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontWeight: 600 }}>Account status</div>
                <div style={{ fontSize: 12, opacity: 0.7 }}>
                  {values.active ? "Active — can sign in" : "Inactive — blocked"}
                </div>
              </div>

              <Switch
                checked={values.active}
                onChange={() => setFieldValue("active", !values.active)}
              />
            </div>

            {/* PASSWORD */}
            <div>
              <label>Password</label>
              <Field
                name="password"
                type="password"
                className={inputCls}
                placeholder={initialUser ? "Leave blank to keep current password" : "Leave empty for default 'password'"}
              />
              <ErrorMessage name="password" component="div" className='text-red-600 text-xs' />
            </div>
            
          </Form>
        )}
      </Formik>
    </Offcanvas>
  );
};

export default UserDrawer;