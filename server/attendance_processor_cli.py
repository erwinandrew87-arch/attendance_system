#!/usr/bin/env python3
"""
CLI wrapper for attendance processor
Usage: python3 attendance_processor_cli.py <input_csv> <output_xlsx>
"""

import sys
import json
from attendance_processor import AttendanceProcessor

def main():
    if len(sys.argv) != 3:
        print("Usage: python3 attendance_processor_cli.py <input_csv> <output_xlsx>", file=sys.stderr)
        sys.exit(1)
    
    input_file = sys.argv[1]
    output_file = sys.argv[2]
    
    try:
        # Process the CSV
        processor = AttendanceProcessor(input_file)
        
        # Get summary
        summary = processor.get_summary()
        
        # Generate and save Excel
        processor.save_excel(output_file)
        
        # Output summary as JSON to stdout
        print(json.dumps({
            'success': True,
            'summary': summary,
            'output_file': output_file
        }))
        
    except ValueError as e:
        # Validation errors
        print(json.dumps({
            'success': False,
            'error': str(e),
            'error_type': 'validation'
        }), file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        # Other errors
        print(json.dumps({
            'success': False,
            'error': str(e),
            'error_type': 'processing'
        }), file=sys.stderr)
        sys.exit(1)

if __name__ == '__main__':
    main()
