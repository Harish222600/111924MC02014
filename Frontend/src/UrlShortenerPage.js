import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  IconButton,
  Button,
  TextField,
  Box,
  Paper,
  Alert,
  CircularProgress,
  Grid,
  Tooltip,
  Card,
  CardContent,
  Chip,
  Divider,
  Fade,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
} from '@mui/material';
import { ContentCopy, BarChart, Add, Remove, Home, Link, Schedule, Visibility, Delete } from '@mui/icons-material';


const UrlShortenerPage = () => {
  const [urls, setUrls] = useState([
    { url: '', validity: '', shortcode: '' },
  ]);
  const [results, setResults] = useState([]);
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [allShortUrls, setAllShortUrls] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchAllShortUrls();
  }, []);

  const fetchAllShortUrls = async () => {
    try {
      const response = await fetch('http://localhost:5000/shorturls');
      if (response.ok) {
        const data = await response.json();
        setAllShortUrls(data);
      } else {
        console.error('Failed to fetch all short URLs');
      }
    } catch (error) {
      console.error('Error fetching all short URLs:', error);
    }
  };

  const handleAddUrl = () => {
    if (urls.length < 5) {
      setUrls([...urls, { url: '', validity: '', shortcode: '' }]);
    }
  };

  const handleRemoveUrl = (index) => {
    setUrls(urls.filter((_, i) => i !== index));
  };

  const handleChange = (index, field, value) => {
    const newUrls = [...urls];
    newUrls[index][field] = value;
    setUrls(newUrls);
  };

  const validateUrl = (url) => {
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const validateShortcode = (code) => {
    if (!code) return true;
    const pattern = /^[A-Za-z0-9_-]{4,12}$/;
    return pattern.test(code);
  };

  const handleSubmit = async () => {
    setLoading(true);
    setErrors([]);
    setResults([]);

    const newResults = [];
    const newErrors = [];

    for (let i = 0; i < urls.length; i++) {
      const { url, validity, shortcode } = urls[i];
      if (!url) continue;

      if (!validateUrl(url)) {
        newErrors.push(`Invalid URL format for entry ${i + 1}`);
        continue;
      }

      if (validity && (!Number.isInteger(Number(validity)) || Number(validity) <= 0)) {
        newErrors.push(`Invalid validity for entry ${i + 1}`);
        continue;
      }

      if (shortcode && !validateShortcode(shortcode)) {
        newErrors.push(`Invalid shortcode for entry ${i + 1}`);
        continue;
      }

      try {
        const response = await fetch('http://localhost:5000/shorturls', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url,
            validity: validity ? Number(validity) : undefined,
            shortcode: shortcode || undefined,
          }),
        });

        const data = await response.json();
        if (response.ok) {
          newResults.push({ ...data, originalUrl: url });
        } else {
          newErrors.push(`Error for entry ${i + 1}: ${data.error}`);
        }
      } catch (error) {
        newErrors.push(`Network error for entry ${i + 1}`);
      }
    }

    setResults(newResults);
    setErrors(newErrors);
    setLoading(false);

    // After successful creation, refresh all short URLs list
    fetchAllShortUrls();
  };

  const handleCopy = (shortLink) => {
    navigator.clipboard.writeText(shortLink);
  };

  const handleViewStats = (shortcode) => {
    navigate(`/stats?shortcode=${shortcode}`);
  };

  const handleDeactivate = async (shortcode) => {
    try {
      const response = await fetch(`http://localhost:5000/shorturls/${shortcode}/deactivate`, {
        method: 'PATCH',
      });
      if (response.ok) {
        fetchAllShortUrls();
      } else {
        console.error('Failed to deactivate short URL');
      }
    } catch (error) {
      console.error('Error deactivating short URL:', error);
    }
  };

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      bgcolor: '#fafafa',
      py: 4
    }}>
      <Container maxWidth="lg">
        {/* Header */}
        <Box sx={{ textAlign: 'center', mb: 6 }}>
          <Typography 
            variant="h3" 
            sx={{ 
              fontWeight: 400, 
              color: 'text.primary', 
              mb: 2
            }}
          >
            URL Shortener
          </Typography>
          <Typography 
            variant="h6" 
            sx={{ 
              color: 'text.secondary', 
              fontWeight: 300,
              mb: 4
            }}
          >
            Create short, memorable links in seconds
          </Typography>

        </Box>
      
        {/* URL Creation Form */}
        <Card elevation={2} sx={{ mb: 4, borderRadius: 2 }}>
          <Box sx={{ 
            bgcolor: 'white',
            p: 3,
            borderBottom: '1px solid #e0e0e0'
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <Link sx={{ mr: 2, color: 'text.secondary' }} />
              <Typography variant="h5" sx={{ fontWeight: 500, color: 'text.primary' }}>
                Create Short URLs
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Transform long URLs into short, shareable links
            </Typography>
          </Box>
          
          <CardContent sx={{ p: 3 }}>
            {urls.map((urlData, index) => (
              <Box key={index} sx={{ mb: 3, p: 3, border: '1px solid #e0e0e0', borderRadius: 2, bgcolor: '#fafafa' }}>
                <Grid container spacing={3} alignItems="flex-end">
                  <Grid item xs={12} md={5}>
                    <TextField
                      fullWidth
                      label="Original URL"
                      placeholder="https://example.com"
                      value={urlData.url}
                      onChange={(e) => handleChange(index, 'url', e.target.value)}
                      error={urlData.url && !validateUrl(urlData.url)}
                      helperText={urlData.url && !validateUrl(urlData.url) ? 'Please enter a valid URL' : ''}
                      variant="outlined"
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <TextField
                      fullWidth
                      label="Validity (minutes)"
                      type="number"
                      placeholder="30"
                      value={urlData.validity}
                      onChange={(e) => handleChange(index, 'validity', e.target.value)}
                      error={urlData.validity && (!Number.isInteger(Number(urlData.validity)) || Number(urlData.validity) <= 0)}
                      helperText={urlData.validity && (!Number.isInteger(Number(urlData.validity)) || Number(urlData.validity) <= 0) ? 'Must be a positive number' : ''}
                      variant="outlined"
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <TextField
                      fullWidth
                      label="Custom Shortcode (optional)"
                      placeholder="mycode"
                      value={urlData.shortcode}
                      onChange={(e) => handleChange(index, 'shortcode', e.target.value)}
                      error={urlData.shortcode && !validateShortcode(urlData.shortcode)}
                      helperText={urlData.shortcode && !validateShortcode(urlData.shortcode) ? '4-12 characters, letters, numbers, _ and - only' : ''}
                      variant="outlined"
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={12} md={1}>
                    {urls.length > 1 && (
                      <IconButton 
                        onClick={() => handleRemoveUrl(index)}
                        size="small"
                        sx={{ color: 'text.secondary' }}
                      >
                        <Delete />
                      </IconButton>
                    )}
                  </Grid>
                </Grid>
              </Box>
            ))}
            
            <Divider sx={{ my: 3 }} />
            
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                startIcon={<Add />}
                onClick={handleAddUrl}
                disabled={urls.length >= 5}
                sx={{ 
                  textTransform: 'none',
                  borderRadius: 2
                }}
              >
                Add Another URL
              </Button>
              <Button
                variant="contained"
                onClick={handleSubmit}
                disabled={loading || urls.every(url => !url.url)}
                startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <Link />}
                sx={{ 
                  textTransform: 'none',
                  borderRadius: 2,
                  px: 3
                }}
              >
                {loading ? 'Creating...' : 'Create Short URLs'}
              </Button>
            </Box>
          </CardContent>
        </Card>
        
        {errors.length > 0 && (
          <Fade in={true}>
            <Alert 
              severity="error" 
              sx={{ 
                mb: 3, 
                borderRadius: 2,
                '& .MuiAlert-message': { width: '100%' }
              }}
            >
              <Typography variant="subtitle2" gutterBottom>
                Please fix the following errors:
              </Typography>
              {errors.map((error, index) => (
                <Typography key={index} variant="body2" sx={{ mb: 0.5 }}>
                  • {error}
                </Typography>
              ))}
            </Alert>
          </Fade>
        )}
        
        {results.length > 0 && (
          <Alert severity="success" sx={{ mb: 4, borderRadius: 2 }}>
            <Typography variant="subtitle2" gutterBottom>
              Successfully created {results.length} short URL{results.length > 1 ? 's' : ''}!
            </Typography>
            {results.map((result, index) => (
              <Box key={index} sx={{ mb: 2, p: 2, bgcolor: 'rgba(76, 175, 80, 0.05)', borderRadius: 1, border: '1px solid rgba(76, 175, 80, 0.2)' }}>
                <Typography variant="body2" color="text.secondary" sx={{ 
                  overflow: 'hidden', 
                  textOverflow: 'ellipsis', 
                  whiteSpace: 'nowrap',
                  mb: 1
                }}>
                  <Tooltip title={result.originalUrl} placement="top">
                    <span>Original: {result.originalUrl}</span>
                  </Tooltip>
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Typography variant="body1" sx={{ fontFamily: 'monospace', fontWeight: 'bold', flex: 1 }}>
                    {result.shortLink}
                  </Typography>
                  <IconButton 
                    onClick={() => handleCopy(result.shortLink)}
                    title="Copy to clipboard"
                    size="small"
                  >
                    <ContentCopy />
                  </IconButton>
                </Box>
                <Typography variant="caption" color="text.secondary">
                  Expires: {new Date(result.expiry).toLocaleString()}
                </Typography>
              </Box>
            ))}
          </Alert>
        )}

        {/* Existing Short URLs */}
        {allShortUrls.length > 0 && (
          <Card elevation={2} sx={{ borderRadius: 2 }}>
            <Box sx={{ 
              bgcolor: 'white',
              p: 3,
              borderBottom: '1px solid #e0e0e0'
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Visibility sx={{ mr: 2, color: 'text.secondary' }} />
                <Typography variant="h5" sx={{ fontWeight: 500, color: 'text.primary' }}>
                  Your Short URLs
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Manage and track all your shortened links
              </Typography>
            </Box>
              
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Original URL</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Short Link</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Created</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Expiry</TableCell>
                    <TableCell sx={{ fontWeight: 600, textAlign: 'center' }}>Clicks</TableCell>
                    <TableCell sx={{ fontWeight: 600, textAlign: 'center' }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {allShortUrls.map((url, index) => (
                    <TableRow 
                      key={index} 
                      sx={{ 
                        '&:hover': { bgcolor: '#f5f5f5' },
                        '&:last-child td': { border: 0 }
                      }}
                    >
                      <TableCell sx={{ maxWidth: 300 }}>
                        <Tooltip title={url.originalUrl} placement="top">
                          <Typography 
                            variant="body2" 
                            sx={{ 
                              overflow: 'hidden', 
                              textOverflow: 'ellipsis', 
                              whiteSpace: 'nowrap',
                              cursor: 'pointer',
                              color: 'text.secondary'
                            }}
                          >
                            {url.originalUrl}
                          </Typography>
                        </Tooltip>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography 
                            variant="body2" 
                            sx={{ 
                              fontFamily: 'monospace', 
                              fontWeight: 500
                            }}
                          >
                            <a 
                              href={`http://localhost:5000/${url.shortcode}`} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              style={{ 
                                textDecoration: 'none', 
                                color: 'inherit' 
                              }}
                            >
                              {`http://localhost:5000/${url.shortcode}`}
                            </a>
                          </Typography>
                          <IconButton 
                            onClick={() => handleCopy(`http://localhost:5000/${url.shortcode}`)} 
                            size="small"
                          >
                            <ContentCopy fontSize="small" />
                          </IconButton>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {new Date(url.createdAt).toLocaleString()}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {new Date(url.expiry).toLocaleString()}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Typography variant="body2" color="text.secondary">
                          {url.totalClicks}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                          <Button 
                            variant="outlined" 
                            color="error" 
                            size="small" 
                            onClick={() => handleDeactivate(url.shortcode)}
                            sx={{ 
                              textTransform: 'none',
                              borderRadius: 2
                            }}
                          >
                            Deactivate
                          </Button>
                          <Button
                            variant="outlined"
                            startIcon={<BarChart />}
                            size="small"
                            onClick={() => handleViewStats(url.shortcode)}
                            sx={{ 
                              textTransform: 'none',
                              borderRadius: 2
                            }}
                          >
                            Stats
                          </Button>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        )}
      </Container>
    </Box>
  );
};

export default UrlShortenerPage;
