// composables/useApi.ts
import { useRuntimeConfig } from '#app'

export function useApi() {
  const config = useRuntimeConfig()
  const baseURL = config.public.apiBase || 'http://localhost:8000'

  // CSRF 토큰 확보
  const getCsrf = async () => {
    await $fetch(`${baseURL}/sanctum/csrf-cookie`, {
      credentials: 'include',
    })
  }

  // 쿠키에서 XSRF-TOKEN 추출
  const getXsrfToken = () => {
    if(process.client) {
      const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/)
      return match ? decodeURIComponent(match[1]) : null
    }
    return null
  }

  // API 요청 
  const apiFetch = async <T = any>(
    url: string,
    options: any = {}
  ): Promise<T> => {
    if (process.client && !getXsrfToken()) {
      await getCsrf()
    }
    const token = getXsrfToken()

    return await $fetch<T>(`${baseURL}${url}`, {
      credentials: 'include',
      headers: {
        Accept: 'application/json', // 클라이언트가 JSON 응답을 원한다"고 서버에 알려줌
        ...options.headers,
        ...(token && { 'X-XSRF-TOKEN': token }), // 토큰 헤더 추가!
      },
      ...options,
    })
  }
  /** 
   * Vue에서 API를 호출하는 경우
   * GET /api/me
   * Accept: application/json
   * 그러면 Laravel은
   * "아, 이 클라이언트는 HTML 페이지가 아니라 JSON 응답을 원하네."
   * 라고 판단해서
   * 리다이렉트 대신
   * 401 Unauthorized
   * Content-Type: application/json
   * {
   *  "message": "Unauthenticated."
   * }
   * SPA(Vue) + Laravel API에서는 거의 항상
   * Accept: 'application/json'를 넣어줌
   * 안 넣으면 라라벨이 웹페이지(html)달라는줄알고 /dashboard method:get 요청보냈을때 로그인 안되어있을경우 login페이지로 리다이렉트 하려고 함
   * */ 


  return { apiFetch, getCsrf }
}
