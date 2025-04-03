#!/bin/bash

# Install dependencies
npm install

# Create next-env.d.ts
touch next-env.d.ts

# Initialize Next.js
npm run dev 