# Uploads Directory

This directory stores uploaded Excel and CSV files for analysis.

## Security Notes

- Files are stored temporarily for processing
- File size is limited to 10MB per file
- Maximum 5 files per upload
- Only Excel (.xlsx, .xls) and CSV files are accepted
- Files are automatically cleaned up after processing (optional)

## File Structure

Uploaded files are named with the following pattern:
`files-{timestamp}-{random-id}.{extension}`

This ensures unique file names and prevents conflicts.

## Cleanup

Consider implementing automated cleanup of old files to manage disk space:
- Delete files older than 30 days
- Archive large datasets to cloud storage
- Implement file compression for long-term storage
