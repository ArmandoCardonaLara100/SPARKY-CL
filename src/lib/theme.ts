"use client";
import { createTheme } from "@mui/material/styles";

/**
 * Sparky.CL warm earth-tone palette
 *
 * Background (lightest):  #F9F8F6
 * Paper/Cards:            #EFE9E3
 * Surface/elevated cards: #D9CFC7
 * Accent/Primary actions: #C9B59C
 * Dark accent (text-safe with white): #7A5E3A
 */

const theme = createTheme({
  palette: {
    primary: {
      main: "#C9B59C",      // Accent buttons, chips, highlights
      light: "#E8DED3",     // Hover tints
      dark: "#7A5E3A",      // Active sidebar, pressed states — good contrast with white (5.9:1)
      contrastText: "#1C1409", // Dark brown — readable on light primary
    },
    secondary: {
      main: "#8B7450",      // Supporting accent
      light: "#A8936F",
      dark: "#5C4122",
      contrastText: "#FFFFFF",
    },
    background: {
      default: "#F9F8F6",   // Page background
      paper: "#EFE9E3",     // Cards, dialogs, drawers
    },
    text: {
      primary: "#1C1409",   // Very dark warm brown
      secondary: "#5E4B35", // Mid warm brown
    },
    divider: "#D9CFC7",
    error: { main: "#ba1a1a" },
    success: { main: "#2e7d32" },
    warning: { main: "#e65c00" },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h4: { fontWeight: 600 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    subtitle1: { fontWeight: 500 },
  },
  shape: {
    borderRadius: 16,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 50,
          textTransform: "none",
          fontWeight: 600,
          paddingLeft: 24,
          paddingRight: 24,
        },
        contained: {
          // Use dark accent for contained buttons — ensures white text is readable
          backgroundColor: "#7A5E3A",
          color: "#FFFFFF",
          boxShadow: "0 2px 8px rgba(122,94,58,0.30)",
          "&:hover": {
            backgroundColor: "#5C4122",
            boxShadow: "0 4px 12px rgba(92,65,34,0.35)",
          },
          "&:disabled": {
            backgroundColor: "#D9CFC7",
            color: "#9E8E7E",
          },
        },
        outlined: {
          borderColor: "#C9B59C",
          color: "#7A5E3A",
          "&:hover": {
            backgroundColor: "#F2EDE5",
            borderColor: "#7A5E3A",
          },
        },
        text: {
          color: "#7A5E3A",
          "&:hover": {
            backgroundColor: "#F2EDE5",
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 20,
          backgroundColor: "#EFE9E3",
          boxShadow: "0 1px 4px rgba(92,65,34,0.08), 0 4px 16px rgba(92,65,34,0.06)",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          backgroundColor: "#EFE9E3",
        },
        elevation1: {
          boxShadow: "0 1px 4px rgba(92,65,34,0.08), 0 2px 8px rgba(92,65,34,0.05)",
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRadius: "0 24px 24px 0",
          backgroundColor: "#EFE9E3",
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 24,
          backgroundColor: "#EFE9E3",
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: "outlined",
      },
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-root": {
            borderRadius: 12,
            backgroundColor: "#F9F8F6",
            "& fieldset": {
              borderColor: "#C9B59C",
            },
            "&:hover fieldset": {
              borderColor: "#8B7450",
            },
            "&.Mui-focused fieldset": {
              borderColor: "#7A5E3A",
            },
          },
          "& .MuiInputLabel-root.Mui-focused": {
            color: "#7A5E3A",
          },
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        outlined: {
          backgroundColor: "#F9F8F6",
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
        },
        colorPrimary: {
          backgroundColor: "#C9B59C",
          color: "#1C1409",
        },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          "& .MuiTableCell-head": {
            fontWeight: 700,
            backgroundColor: "#D9CFC7",   // Surface/Cards colour
            color: "#1C1409",
          },
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          "&:hover td": {
            backgroundColor: "#F2EDE5",
          },
        },
      },
    },
    MuiTableContainer: {
      styleOverrides: {
        root: {
          backgroundColor: "#EFE9E3",
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          marginBottom: 4,
          "&:hover": {
            backgroundColor: "#D9CFC7",
          },
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 600,
          "&.Mui-selected": {
            color: "#7A5E3A",
          },
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: {
          backgroundColor: "#7A5E3A",
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 12,
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: "#EFE9E3",
        },
      },
    },
    MuiAvatar: {
      styleOverrides: {
        root: {
          backgroundColor: "#7A5E3A",
        },
      },
    },
    MuiFab: {
      styleOverrides: {
        root: {
          backgroundColor: "#7A5E3A",
          color: "#FFFFFF",
          "&:hover": {
            backgroundColor: "#5C4122",
          },
        },
      },
    },
  },
});

export default theme;
