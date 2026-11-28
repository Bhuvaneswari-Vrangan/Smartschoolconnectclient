import { Box, Typography } from '@mui/material';
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded';

export default function Brand({ light = false }: { light?: boolean }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Box sx={{ width: 34, height: 34, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: 'primary.main', color: '#fff' }}>
        <SchoolRoundedIcon fontSize="small" />
      </Box>
      <Typography sx={{ fontWeight: 800, fontSize: 18, letterSpacing: -0.3, color: light ? '#fff' : 'text.primary' }}>
        school<span style={{ color: light ? '#9fd8ff' : '#2f5bea' }}>connect</span>
      </Typography>
    </Box>
  );
}
