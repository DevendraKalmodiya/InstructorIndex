const getDataUri = (file) => {
  if (!file || !file.buffer) return null;
  return `data:${file.mimetype || 'application/octet-stream'};base64,${file.buffer.toString("base64")}`;
};

export default getDataUri;
