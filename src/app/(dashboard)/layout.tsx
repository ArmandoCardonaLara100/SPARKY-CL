"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/components/ui/AuthProvider";
import LoginModal from "@/components/ui/LoginModal";
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  Divider,
  Avatar,
  Tooltip,
  CircularProgress,
  Chip,
} from "@mui/material";
import {
  People,
  Receipt,
  Description,
  PointOfSale,
  Inventory,
  ManageAccounts,
  ElectricBolt,
  Menu as MenuIcon,
  Logout,
} from "@mui/icons-material";

const DRAWER_WIDTH = 240;

const navItems = [
  { label: "Clientes", icon: <People />, path: "/clients", roles: ["admin", "employee"] },
  { label: "Tickets", icon: <Receipt />, path: "/tickets", roles: ["admin", "employee"] },
  { label: "Facturas", icon: <Description />, path: "/bills", roles: ["admin", "employee"] },
  { label: "Corte de Caja", icon: <PointOfSale />, path: "/corte", roles: ["admin", "employee"] },
  { label: "Productos", icon: <Inventory />, path: "/products", roles: ["admin"] },
  { label: "Usuarios", icon: <ManageAccounts />, path: "/users", roles: ["admin"] },
];

/** Live clock in León, Gto (America/Mexico_City) */
function LiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatted = now.toLocaleString("es-MX", {
    timeZone: "America/Mexico_City",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  return (
    <Box sx={{ px: 2, pb: 1 }}>
      <Typography
        variant="caption"
        sx={{
          display: "block",
          fontFamily: "'Roboto Mono', monospace",
          color: "text.secondary",
          fontSize: 11,
          letterSpacing: 0.3,
          lineHeight: 1.4,
        }}
      >
        {formatted}
      </Typography>
    </Box>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/");
    }
  }, [user, loading, router]);

  const handleLogout = async () => {
    await logout();
    router.replace("/");
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!user) {
    return <LoginModal open />;
  }

  const visibleNavItems = navItems.filter((item) =>
    item.roles.includes(user.role)
  );

  const drawerContent = (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Logo */}
      <Box sx={{ p: 2.5, display: "flex", alignItems: "center", gap: 1.5 }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: 2.5,
            bgcolor: "primary.dark",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ElectricBolt sx={{ color: "white", fontSize: 22 }} />
        </Box>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1, color: "primary.dark" }}>
            Sparky.CL
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Gestión Empresarial
          </Typography>
        </Box>
      </Box>
      <Divider />

      {/* Nav */}
      <List sx={{ flex: 1, px: 1.5, py: 1 }}>
        {visibleNavItems.map((item) => {
          const active = pathname.startsWith(item.path);
          return (
            <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                selected={active}
                onClick={() => {
                  router.push(item.path);
                  setMobileOpen(false);
                }}
                sx={{
                  borderRadius: 2.5,
                  "&.Mui-selected": {
                    bgcolor: "primary.dark",
                    color: "white",
                    "& .MuiListItemIcon-root": { color: "white" },
                    "&:hover": { bgcolor: "secondary.dark" },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 36, color: active ? "white" : "text.secondary" }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  slotProps={{ primary: { style: { fontWeight: active ? 600 : 400, fontSize: 14 } } }}
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider />

      {/* Live clock */}
      <Box sx={{ pt: 1.5 }}>
        <LiveClock />
      </Box>

      {/* User box */}
      <Box sx={{ px: 2, pb: 2, display: "flex", alignItems: "center", gap: 1.5 }}>
        <Avatar sx={{ width: 36, height: 36, bgcolor: "primary.dark", fontSize: 14 }}>
          {user.displayName.charAt(0).toUpperCase()}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
            {user.displayName}
          </Typography>
          <Chip
            label={user.role === "admin" ? "Admin" : "Empleado"}
            size="small"
            color={user.role === "admin" ? "primary" : "default"}
            sx={{ height: 18, fontSize: 10, mt: 0.25 }}
          />
        </Box>
        <Tooltip title="Cerrar sesión">
          <IconButton size="small" onClick={handleLogout} color="error">
            <Logout fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      <Box
        component="nav"
        sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", md: "none" },
            "& .MuiDrawer-paper": { width: DRAWER_WIDTH, boxSizing: "border-box" },
          }}
        >
          {drawerContent}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: "none", md: "block" },
            "& .MuiDrawer-paper": {
              width: DRAWER_WIDTH,
              boxSizing: "border-box",
              border: "none",
              boxShadow: "2px 0 8px rgba(0,0,0,0.06)",
            },
          }}
          open
        >
          {drawerContent}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          minHeight: "100vh",
          bgcolor: "background.default",
        }}
      >
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            display: { md: "none" },
            bgcolor: "background.paper",
            color: "text.primary",
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          <Toolbar>
            <IconButton
              edge="start"
              onClick={() => setMobileOpen(true)}
              sx={{ mr: 1 }}
            >
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" sx={{ fontWeight: 700, color: "primary.dark" }}>
              Sparky.CL
            </Typography>
          </Toolbar>
        </AppBar>
        <Box sx={{ p: { xs: 2, md: 3 } }}>{children}</Box>
      </Box>
    </Box>
  );
}
