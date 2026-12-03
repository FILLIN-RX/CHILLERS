self.__BUILD_MANIFEST = {
  "__rewrites": {
    "afterFiles": [
      {
        "source": "/api/nextauth/:path*",
        "destination": "/api/nextauth/:path*"
      },
      {
        "source": "/api/auth/signin/:path*",
        "destination": "/api/nextauth/signin/:path*"
      },
      {
        "source": "/api/auth/callback/:path*",
        "destination": "/api/nextauth/callback/:path*"
      },
      {
        "source": "/api/auth/session",
        "destination": "/api/nextauth/session"
      },
      {
        "source": "/api/auth/csrf",
        "destination": "/api/nextauth/csrf"
      },
      {
        "source": "/api/auth/providers",
        "destination": "/api/nextauth/providers"
      },
      {
        "source": "/api/:path*"
      }
    ],
    "beforeFiles": [],
    "fallback": []
  },
  "sortedPages": [
    "/_app",
    "/_error"
  ]
};self.__BUILD_MANIFEST_CB && self.__BUILD_MANIFEST_CB()