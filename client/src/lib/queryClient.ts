import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  console.log(`Making ${method} request to ${url}`, data);
  const res = await fetch(url, {
    method,
    headers: {
      ...(data ? { "Content-Type": "application/json" } : {}),
      "Accept": "application/json",
      "Cache-Control": "no-cache"
    },
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include", // Always include credentials (cookies)
  });

  if (!res.ok) {
    console.error(`Request failed for ${url}: ${res.status} ${res.statusText}`);
    await throwIfResNotOk(res);
  } else {
    console.log(`Request succeeded for ${url}: ${res.status}`);
  }
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    console.log(`Making query request to ${queryKey[0]}`);
    const res = await fetch(queryKey[0] as string, {
      method: 'GET',
      headers: {
        "Accept": "application/json",
        "Cache-Control": "no-cache"
      },
      credentials: "include", // Always include credentials (cookies)
    });

    console.log(`Query response for ${queryKey[0]}: ${res.status}`);
    
    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      console.log(`Unauthorized request to ${queryKey[0]}, returning null as configured`);
      return null;
    }

    if (!res.ok) {
      console.error(`Query failed for ${queryKey[0]}: ${res.status} ${res.statusText}`);
      await throwIfResNotOk(res);
    }
    
    const data = await res.json();
    console.log(`Query data for ${queryKey[0]}:`, data);
    return data;
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
