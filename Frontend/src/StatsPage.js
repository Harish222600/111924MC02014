import React, { useEffect, useState } from 'react';
import {
  Container,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Paper,
  Collapse,
  IconButton,
  Box,
  CircularProgress,
  Button,
} from '@mui/material';
import { KeyboardArrowDown, KeyboardArrowUp, ArrowBack } from '@mui/icons-material';
import { useLocation, useNavigate } from 'react-router-dom';

function useQuery() {
  return new URLSearchParams(useLocation().search);
}

const StatsPage = () => {
  const query = useQuery();
  const shortcode = query.get('shortcode');
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [openRows, setOpenRows] = useState({});

  useEffect(() => {
    if (!shortcode) return;
    setLoading(true);
    fetch(`http://localhost:5000/shorturls/${shortcode}`)
      .then((res) => {
        if (!res.ok) {
          throw new Error('Failed to fetch stats');
        }
        return res.json();
      })
      .then((data) => {
        setStats(data);
        setError(null);
      })
      .catch((err) => {
        setError(err.message);
        setStats(null);
      })
      .finally(() => setLoading(false));
  }, [shortcode]);

  const toggleRow = (index) => {
    setOpenRows((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  if (!shortcode) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Typography variant="h6">No shortcode provided in query.</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ mt: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Button
          variant="outlined"
          startIcon={<ArrowBack />}
          onClick={() => navigate('/')}
        >
          Back to Home
        </Button>
        <Typography variant="h4" gutterBottom>
          URL Statistics for: {shortcode}
        </Typography>
      </Box>
      {loading && <CircularProgress />}
      {error && (
        <Typography color="error" variant="body1">
          {error}
        </Typography>
      )}
      {stats && (
        <>
          <Typography variant="body1" gutterBottom>
            Original URL: {stats.originalUrl}
          </Typography>
          <Typography variant="body1" gutterBottom>
            Created At: {new Date(stats.createdAt).toLocaleString()}
          </Typography>
          <Typography variant="body1" gutterBottom>
            Expiry: {new Date(stats.expiry).toLocaleString()}
          </Typography>
          <Typography variant="body1" gutterBottom>
            Total Clicks: {stats.totalClicks}
          </Typography>
          <Paper>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell />
                  <TableCell>Timestamp</TableCell>
                  <TableCell>Referrer</TableCell>
                  <TableCell>Country</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {stats.clicks.map((click, index) => (
                  <React.Fragment key={index}>
                    <TableRow>
                      <TableCell>
                        <IconButton
                          size="small"
                          onClick={() => toggleRow(index)}
                        >
                          {openRows[index] ? (
                            <KeyboardArrowUp />
                          ) : (
                            <KeyboardArrowDown />
                          )}
                        </IconButton>
                      </TableCell>
                      <TableCell>{new Date(click.timestamp).toLocaleString()}</TableCell>
                      <TableCell>{click.referrer || '-'}</TableCell>
                      <TableCell>{click.geo?.country || '-'}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={4}>
                        <Collapse in={openRows[index]} timeout="auto" unmountOnExit>
                          <Box margin={1}>
                            <Typography variant="body2" gutterBottom>
                              User Agent: {click.userAgent || 'N/A'}
                            </Typography>
                          </Box>
                        </Collapse>
                      </TableCell>
                    </TableRow>
                  </React.Fragment>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </>
      )}
    </Container>
  );
};

export default StatsPage;
