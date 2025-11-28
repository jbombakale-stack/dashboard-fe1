import React from "react";
import { TextField, Box, Typography, Paper } from "@mui/material";

const Step1Personal = ({ formData, setFormData }) => {
  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  return (
    <Paper elevation={0} sx={{ p: 3, bgcolor: "background.paper", color: "text.primary" }}>
      <Typography variant="h6" mb={3} sx={{ fontWeight: "bold", color: "text.secondary" }}>
        Personal Details
      </Typography>
      <Box component="form" noValidate autoComplete="off" sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <TextField label="First Name" name="firstName" fullWidth value={formData.firstName || ""} onChange={handleChange} />
        <TextField label="Last Name" name="lastName" fullWidth value={formData.lastName || ""} onChange={handleChange} />
        <TextField label="Email" name="email" type="email" fullWidth value={formData.email || ""} onChange={handleChange} />
        <TextField label="Phone" name="phone" fullWidth value={formData.phone || ""} onChange={handleChange} />
      </Box>
    </Paper>
  );
};

export default Step1Personal;
