import { Platform, Alert } from 'react-native';
import { User, AuthResponse, Meal, AddItemResponse, MealType, AnalyseMealResponse, Food, Goals, DeleteItemResponse, Exercise } from '@/types/api';
import { router } from 'expo-router';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://139.199.2.212/api';
const DEFAULT_TIMEOUT_MS = Number(process.env.EXPO_PUBLIC_API_TIMEOUT_MS || '60000');

class ApiService {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
  }

  clearToken() {
    this.token = null;
  }

  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    
    const headers: { [key: string]: string } = {};

    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const method = (options.method || 'GET').toUpperCase();
    const customTimeout = (options as any)?.timeoutMs as number | undefined;
    const maxAttempts = method === 'GET' ? 2 : 1; // retry GET once on timeout/network error
    let lastError: any;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = new AbortController();
      const effectiveTimeout = customTimeout ?? DEFAULT_TIMEOUT_MS;
      const timeoutId = setTimeout(() => controller.abort(), effectiveTimeout);
      try {
        console.info(`[API] ${method} ${url} (attempt ${attempt}/${maxAttempts}, timeout ${effectiveTimeout}ms)`);
        const response = await fetch(url, {
          ...options,
          headers: {
            ...headers,
            ...(options.headers as any),
          },
          signal: controller.signal,
        });

      if (response.status === 401) {
        this.clearToken();
        Alert.alert('Session Expired', 'Please log in again.');
        router.push({
          pathname: '/auth/login',
        });
        throw new Error('Session Expired. Please log in again.');
      }

      if (!response.ok) {
        const errorData: any = await response.json().catch(() => ({}));
        const serverMessage = (
          errorData?.message ||
          errorData?.error ||
          (Array.isArray(errorData?.errors) ? errorData.errors.map((e: any) => e?.message || e?.msg).filter(Boolean).join('; ') : undefined) ||
          errorData?.detail ||
          errorData?.description
        );
        if (serverMessage) {
          console.warn('API error response:', serverMessage, errorData);
        }
        throw new Error(serverMessage || `HTTP ${response.status}`);
      }
      if (response.status === 204) {
        return {} as T;
      }
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        return await response.json();
      }
      return {} as T;
      } catch (error: any) {
        lastError = error;
        const isAbort = error?.name === 'AbortError';
        const isNetwork = error?.message?.includes('Network') || error?.message?.includes('fetch');
        if (attempt < maxAttempts && (isAbort || isNetwork)) {
          continue;
        }
        console.warn('API Request failed:', error);
        throw error;
      } finally {
        clearTimeout(timeoutId);
      }
    }
    throw lastError;
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    return this.makeRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      // extend timeout for auth flows
      // @ts-ignore
      timeoutMs: 60000,
    });
  }

  async register(email: string, password: string, name: string): Promise<AuthResponse> {
    return this.makeRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
      // extend timeout for auth flows
      // @ts-ignore
      timeoutMs: 60000,
    });
  }

  async getCurrentUser(): Promise<User> {
    return this.makeRequest<User>('/auth/profile');
  }

  async getTodayMeals(): Promise<Meal[]> {
    const today = new Date().toISOString().split('T')[0];
    return this.makeRequest<Meal[]>(`/meals/date?date=${today}`);
  }

  async getMealsByDate(date: Date ): Promise<Meal[]> {
    return this.makeRequest<Meal[]>(`/meals/date?date=${date.toISOString().split('T')[0]}`);
  }

  async getMealHistory(page: number = 1, limit: number = 20): Promise<Meal[]> {
    return this.makeRequest<Meal[]>(`/meals?page=${page}&limit=${limit}`);
  }

  async createMeal(mealType: MealType, date:string): Promise<Meal> {
    return this.makeRequest<Meal>(`/meals`, {
      method: 'POST',
      body: JSON.stringify({ type: mealType, date }),
    });
  }

  async getFoodByBarcode(barcode: string): Promise<Food> {
    return this.makeRequest<Food>(`/foods/barcode/${barcode}`);
  }

  async addItemByBarcode(mealId: string, barcode: string, quantity: number = 1): Promise<AddItemResponse> {
    return this.makeRequest<AddItemResponse>(`/meals/${mealId}/add-item-by-barcode`, {
      method: 'POST',
      body: JSON.stringify({ barcode, quantity }),
    });
  }

  async AnalyseItemByImage(imageUri: string, context: string = 'Lunch plate'): Promise<AnalyseMealResponse> {
    const formData = new FormData();
    
    if (Platform.OS === 'web') {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      formData.append('file', blob, 'meal-image.jpg');
    } else {
      formData.append('file', {
        uri: imageUri,
        name: 'meal-image.jpg',
        type: 'image/jpeg',
      } as any);
    }

    return this.makeRequest<AnalyseMealResponse>(`/ai-analysis/image`, {
      method: 'POST',
      body: formData,
    });
  }

  async addItemByDescription(mealId: String, description: string): Promise<AddItemResponse> {
    return this.makeRequest<AddItemResponse>(`/meals/${mealId}/analyze-text`, {
      method: 'POST',
      body: JSON.stringify({ description }),
    });
  }

  async deleteFoodFromMeal(mealId: String, foodId: string): Promise<DeleteItemResponse> {
    return this.makeRequest<DeleteItemResponse>(`/meals/${mealId}/delete-food/${foodId}`, {
      method: 'DELETE',
    });
  }

  async analyseMealDescription(description: string): Promise<AnalyseMealResponse> {
    return this.makeRequest<AnalyseMealResponse>(`/ai-analysis/text`, {
      method: 'POST',
      body: JSON.stringify({ description }),
    });
  }

  async addFoodsToMealFromAiAnalyste(mealId: string, foods: Food[]): Promise<AddItemResponse> {
    return this.makeRequest<AddItemResponse>(`/meals/${mealId}/add-new-foods`, {
      method: 'POST',
      body: JSON.stringify({ foods }),
    });
  }
  
  async updateProfile(userId: string, updates: Partial<User>): Promise<User> {
    return this.makeRequest<User>(`/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  async updateUserGoals(goals: Partial<Goals>): Promise<Goals> {
    return this.makeRequest<Goals>('/goals', {
      method: 'POST',
      body: JSON.stringify(goals),
    });
  }

  async getExerciseExamples(params?: { muscle?: string; equipment?: string; limit?: number; offset?: number }) {
  const query = [];
  if (params?.muscle) query.push(`muscle=${encodeURIComponent(params.muscle)}`);
  if (params?.equipment) query.push(`equipment=${encodeURIComponent(params.equipment)}`);
  if (params?.limit) query.push(`limit=${params.limit}`);
  if (params?.offset) query.push(`offset=${params.offset}`);
  const url = `/exercises/examples${query.length ? '?' + query.join('&') : ''}`;
  return this.makeRequest<Exercise[]>(url);
}
}

export const apiService = new ApiService();