import { __ } from "@wordpress/i18n";
import { Outlet, Link, useLocation } from "react-router-dom";

import Header from "../../../../bpl-tools/Admin/Header";

const Layout = (props) => {
  const location = useLocation();
  const navigation = [
    { name: __("Welcome", "video-gallery-block"), href: "/welcome" },
    { name: __("Demos", "video-gallery-block"), href: "/demos" },
    { name: __("AI Setup", "video-gallery-block"), href: "/ai" },
    { name: __("Pricing", "video-gallery-block"), href: "/pricing" },
    { name: __("Feature Comparison", "video-gallery-block"), href: "/feature-comparison" },
    { name: __("Settings", "video-gallery-block"), href: "/settings" },
  ];

  return (
    <div className="bPlDashboard">
      <Header {...props}>
        <nav className="bPlDashboardNav">
          {navigation?.map((item, index) => (
            <Link
              key={index}
              to={item.href}
              className={`navLink ${
                location.pathname === item.href ? "active" : ""
              }`}>
              {item.name}
            </Link>
          ))}
        </nav>
      </Header>

      <main className="bPlDashboardMain">
        <Outlet />
      </main>
    </div>
  );
};
export default Layout;
