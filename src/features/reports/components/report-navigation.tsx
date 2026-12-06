import { NavLink } from "react-router-dom";

export default function ReportNavigation() {
  return (
    <nav
      aria-label="Report navigation"
      className="mb-6 flex flex-wrap gap-2 border-b border-border pb-3"
    >
      {[
        { to: "/reports", label: "Sales" },
        { to: "/reports/products", label: "Products" },
        { to: "/reports/payments", label: "Payments" },
        { to: "/reports/inventory", label: "Inventory" },
        { to: "/reports/cashiers", label: "Cashiers" },
      ].map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end
          className={({ isActive }) =>
            "inline-flex min-h-10 items-center rounded-control px-4 py-2 text-sm font-medium " +
            (isActive
              ? "bg-primary-soft text-primary"
              : "text-muted hover:bg-surface-muted hover:text-heading")
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
