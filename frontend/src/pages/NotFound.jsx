import { Link } from "react-router-dom"

const NotFound = () => {
  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-gradient-to-br from-[#FFFFE3] via-[#F8FAED] to-[#EEF3F8] py-12 px-4 sm:px-6 lg:px-8">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-12 -left-10 w-64 h-64 bg-[#6D8196]/18 rounded-full blur-3xl" />
        <div className="absolute -bottom-12 -right-10 w-72 h-72 bg-[#8AA0B4]/16 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-md w-full text-center bg-white/90 backdrop-blur-sm rounded-3xl border border-[#D5DEE7] shadow-2xl p-8 sm:p-10">
        <div className="mb-8">
          <div className="mx-auto h-24 w-24 flex items-center justify-center rounded-full bg-gradient-to-br from-[#EAF0F5] to-[#DCE6EF] border border-[#C9D6E1] shadow-lg">
            <svg className="h-12 w-12 text-[#4D6175]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
          </div>
          <h1 className="mt-6 text-6xl sm:text-7xl font-extrabold bg-gradient-to-r from-[#4D6175] via-[#6D8196] to-[#2E4256] bg-clip-text text-transparent">404</h1>
          <h2 className="mt-2 text-2xl font-bold text-[#2E4256]">Page Not Found</h2>
          <p className="mt-4 text-[#5B6B7B] leading-relaxed">
            Sorry, we couldn't find the page you're looking for. The page might have been moved, deleted, or you entered
            the wrong URL.
          </p>
        </div>

        <div className="space-y-4">
          <Link
            to="/"
            className="inline-flex items-center px-6 py-3 text-base font-semibold rounded-xl text-white bg-gradient-to-r from-[#4D6175] to-[#6D8196] border border-[#5A6E82] shadow-lg hover:from-[#3F5569] hover:to-[#5F7387] hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-[#6D8196]/30 transition-all"
          >
            <svg className="mr-2 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
              />
            </svg>
            Go Home
          </Link>

          <div className="text-sm text-[#6F7E8D]">
            <p>Or try one of these helpful links:</p>
            <div className="mt-2 space-x-4">
              <Link to="/track" className="font-semibold text-[#4D6175] hover:text-[#2E4256] transition-colors">
                Track Complaint
              </Link>
              <Link to="/login" className="font-semibold text-[#4D6175] hover:text-[#2E4256] transition-colors">
                Staff Login
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-8 p-4 bg-gradient-to-r from-[#F1F5F8] to-[#E8EEF4] border border-[#D0DBE5] rounded-xl">
          <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-[#4D6175] mb-2">Need Help?</h3>
          <p className="text-sm text-[#5B6B7B] leading-relaxed">
            If you believe this is an error, please contact our support team or try refreshing the page.
          </p>
        </div>
      </div>
    </div>
  )
}

export default NotFound
