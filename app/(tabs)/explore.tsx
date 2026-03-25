import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";

type WeatherApiResponse = {
  current?: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    weather_code: number;
    precipitation: number;
  };
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
    sunrise: string[];
    sunset: string[];
    uv_index_max: number[];
  };
};

type WeatherMeta = {
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  color: string;
};

const getWeatherMeta = (code: number): WeatherMeta => {
  switch (code) {
    case 0:
      return { label: "晴天", icon: "weather-sunny", color: "#f59e0b" };
    case 1:
    case 2:
    case 3:
      return { label: "多云", icon: "weather-partly-cloudy", color: "#64748b" };
    case 45:
    case 48:
      return { label: "雾", icon: "weather-fog", color: "#94a3b8" };
    case 51:
    case 53:
    case 55:
    case 56:
    case 57:
      return { label: "毛毛雨", icon: "weather-rainy", color: "#0ea5e9" };
    case 61:
    case 63:
    case 65:
    case 66:
    case 67:
      return { label: "下雨", icon: "weather-pouring", color: "#0284c7" };
    case 71:
    case 73:
    case 75:
    case 77:
      return { label: "下雪", icon: "weather-snowy", color: "#38bdf8" };
    case 80:
    case 81:
    case 82:
      return { label: "阵雨", icon: "weather-rainy", color: "#0284c7" };
    case 85:
    case 86:
      return { label: "阵雪", icon: "weather-snowy-heavy", color: "#38bdf8" };
    case 95:
    case 96:
    case 99:
      return {
        label: "雷暴",
        icon: "weather-lightning-rainy",
        color: "#7c3aed",
      };
    default:
      return {
        label: "未知天气",
        icon: "weather-cloudy-alert",
        color: "#64748b",
      };
  }
};

export default function TabTwoScreen() {
  const params = useLocalSearchParams<{
    cityName?: string | string[];
    latitude?: string | string[];
    longitude?: string | string[];
  }>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [weather, setWeather] = useState<WeatherApiResponse["current"] | null>(
    null,
  );
  const [dailyWeather, setDailyWeather] = useState<
    WeatherApiResponse["daily"] | null
  >(null);

  const cityName = useMemo(
    () =>
      (Array.isArray(params.cityName) ? params.cityName[0] : params.cityName) ??
      "",
    [params.cityName],
  );
  const latitude = useMemo(
    () =>
      (Array.isArray(params.latitude) ? params.latitude[0] : params.latitude) ??
      "",
    [params.latitude],
  );
  const longitude = useMemo(
    () =>
      (Array.isArray(params.longitude)
        ? params.longitude[0]
        : params.longitude) ?? "",
    [params.longitude],
  );

  useEffect(() => {
    const fetchWeather = async () => {
      if (!latitude || !longitude) {
        setError("未接收到经纬度参数，请返回第一页重新查询");
        return;
      }

      setLoading(true);
      setError("");
      setWeather(null);
      setDailyWeather(null);

      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(latitude)}` +
          `&longitude=${encodeURIComponent(longitude)}` +
          "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,precipitation" +
          "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max" +
          "&timezone=auto";
        const response = await fetch(url);

        if (!response.ok) {
          throw new Error("天气查询失败");
        }

        const data = (await response.json()) as WeatherApiResponse;
        if (!data.current) {
          setError("天气数据为空，请稍后再试");
          return;
        }

        setWeather(data.current);
        setDailyWeather(data.daily ?? null);
      } catch {
        setError("网络异常，暂时无法查询天气");
      } finally {
        setLoading(false);
      }
    };

    fetchWeather();
  }, [latitude, longitude]);

  const currentWeatherMeta = weather
    ? getWeatherMeta(weather.weather_code)
    : null;
  const todaySunrise = dailyWeather?.sunrise?.[0] ?? "--";
  const todaySunset = dailyWeather?.sunset?.[0] ?? "--";
  const todayUv = dailyWeather?.uv_index_max?.[0] ?? "--";

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "left", "right", "bottom"]}
    >
      <ThemedView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title">天气详情</ThemedText>

          <View style={styles.infoCard}>
            <ThemedText style={styles.infoTitle}>
              {cityName || "未知城市"}
            </ThemedText>
            <ThemedText>
              纬度：{latitude || "未知"} | 经度：{longitude || "未知"}
            </ThemedText>
          </View>

          {loading ? <ActivityIndicator size="small" /> : null}
          {error ? (
            <ThemedText style={styles.errorText}>{error}</ThemedText>
          ) : null}

          {weather && currentWeatherMeta ? (
            <View style={styles.weatherHeroCard}>
              <View style={styles.weatherTopRow}>
                <MaterialCommunityIcons
                  name={currentWeatherMeta.icon}
                  size={52}
                  color={currentWeatherMeta.color}
                />
                <View>
                  <ThemedText type="subtitle">
                    {currentWeatherMeta.label}
                  </ThemedText>
                  <ThemedText style={styles.temperatureText}>
                    {weather.temperature_2m}°C
                  </ThemedText>
                </View>
              </View>

              <View style={styles.badgeRow}>
                <View style={styles.badgeCard}>
                  <MaterialCommunityIcons
                    name="thermometer-lines"
                    size={18}
                    color="#ef4444"
                  />
                  <ThemedText>体感 {weather.apparent_temperature}°C</ThemedText>
                </View>
                <View style={styles.badgeCard}>
                  <MaterialCommunityIcons
                    name="water-percent"
                    size={18}
                    color="#0ea5e9"
                  />
                  <ThemedText>湿度 {weather.relative_humidity_2m}%</ThemedText>
                </View>
              </View>

              <View style={styles.badgeRow}>
                <View style={styles.badgeCard}>
                  <MaterialCommunityIcons
                    name="weather-windy"
                    size={18}
                    color="#22c55e"
                  />
                  <ThemedText>风速 {weather.wind_speed_10m} km/h</ThemedText>
                </View>
                <View style={styles.badgeCard}>
                  <MaterialCommunityIcons
                    name="weather-rainy"
                    size={18}
                    color="#3b82f6"
                  />
                  <ThemedText>降水 {weather.precipitation} mm</ThemedText>
                </View>
              </View>

              <View style={styles.detailGrid}>
                <ThemedText>日出：{todaySunrise}</ThemedText>
                <ThemedText>日落：{todaySunset}</ThemedText>
                <ThemedText>紫外线指数：{todayUv}</ThemedText>
              </View>
              <ThemedText style={styles.observedAt}>
                观测时间：{weather.time}
              </ThemedText>
            </View>
          ) : null}

          {dailyWeather ? (
            <View style={styles.dailyCard}>
              <ThemedText type="subtitle">未来天气（7天）</ThemedText>
              {dailyWeather.time.map((day, index) => {
                const dayMeta = getWeatherMeta(
                  dailyWeather.weather_code[index] ?? -1,
                );
                return (
                  <View style={styles.dailyRow} key={day}>
                    <View style={styles.dailyLeft}>
                      <MaterialCommunityIcons
                        name={dayMeta.icon}
                        size={22}
                        color={dayMeta.color}
                      />
                      <ThemedText>{day}</ThemedText>
                    </View>
                    <ThemedText>
                      {dailyWeather.temperature_2m_max[index]}° /{" "}
                      {dailyWeather.temperature_2m_min[index]}°
                    </ThemedText>
                    <ThemedText style={styles.rainText}>
                      降水概率{" "}
                      {dailyWeather.precipitation_probability_max[index]}%
                    </ThemedText>
                  </View>
                );
              })}
            </View>
          ) : null}
        </ScrollView>
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    gap: 12,
    paddingBottom: 28,
  },
  infoCard: {
    borderWidth: 1,
    borderColor: "#dbeafe",
    borderRadius: 12,
    padding: 14,
    gap: 6,
    backgroundColor: "#eff6ff",
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  weatherHeroCard: {
    borderWidth: 1,
    borderColor: "#a5f3fc",
    borderRadius: 14,
    padding: 14,
    gap: 10,
    backgroundColor: "#cffafe",
  },
  weatherTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  temperatureText: {
    fontSize: 20,
    fontWeight: "700",
  },
  badgeRow: {
    flexDirection: "row",
    gap: 10,
  },
  badgeCard: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#bae6fd",
    backgroundColor: "#f0f9ff",
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  detailGrid: {
    gap: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#bae6fd",
    backgroundColor: "#f8fdff",
    padding: 10,
  },
  observedAt: {
    opacity: 0.75,
  },
  dailyCard: {
    borderWidth: 1,
    borderColor: "#ddd6fe",
    borderRadius: 12,
    padding: 14,
    gap: 6,
    backgroundColor: "#faf5ff",
  },
  dailyRow: {
    borderTopWidth: 1,
    borderTopColor: "#ede9fe",
    paddingTop: 10,
    marginTop: 6,
    gap: 4,
  },
  dailyLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  errorText: {
    color: "#dc2626",
  },
  rainText: {
    color: "#2563eb",
  },
});
