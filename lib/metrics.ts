/**
 * Metrics Collection Utility
 * In-memory metrics tracking for monitoring application performance.
 * 
 * Features:
 * - Counter metrics (increment-only values)
 * - Gauge metrics (values that can go up or down)
 * - JSON export for monitoring systems
 */

export interface MetricValue {
  value: number;
  type: 'counter' | 'gauge';
  lastUpdated: string;
}

export interface MetricsSnapshot {
  timestamp: string;
  metrics: Record<string, MetricValue>;
}

/**
 * Metrics Collector
 * Tracks application metrics in memory
 */
export class Metrics {
  private static instance: Metrics;
  private counters: Map<string, number>;
  private gauges: Map<string, number>;

  private constructor() {
    this.counters = new Map();
    this.gauges = new Map();
    this.initializeMetrics();
  }

  /**
   * Get singleton metrics instance
   */
  static getInstance(): Metrics {
    if (!Metrics.instance) {
      Metrics.instance = new Metrics();
    }
    return Metrics.instance;
  }

  /**
   * Initialize default metrics
   */
  private initializeMetrics(): void {
    // Conversion metrics
    this.counters.set('conversion_requests_total', 0);
    this.counters.set('conversion_success_total', 0);
    this.counters.set('conversion_failure_total', 0);

    // Error type metrics
    this.counters.set('validation_errors_total', 0);
    this.counters.set('rate_limit_errors_total', 0);
    this.counters.set('figma_api_errors_total', 0);
    this.counters.set('github_api_errors_total', 0);
    this.counters.set('llm_api_errors_total', 0);
    this.counters.set('code_validation_errors_total', 0);
    this.counters.set('internal_errors_total', 0);

    // API call metrics
    this.counters.set('figma_api_calls_total', 0);
    this.counters.set('github_api_calls_total', 0);
    this.counters.set('llm_api_calls_total', 0);

    // Gauge metrics
    this.gauges.set('active_jobs', 0);
    this.gauges.set('storage_usage_bytes', 0);
  }

  /**
   * Increment a counter metric
   * @param name - Counter name
   * @param value - Amount to increment (default: 1)
   */
  increment(name: string, value: number = 1): void {
    const current = this.counters.get(name) || 0;
    this.counters.set(name, current + value);
  }

  /**
   * Set a gauge metric value
   * @param name - Gauge name
   * @param value - New gauge value
   */
  gauge(name: string, value: number): void {
    this.gauges.set(name, value);
  }

  /**
   * Get current value of a counter
   */
  getCounter(name: string): number {
    return this.counters.get(name) || 0;
  }

  /**
   * Get current value of a gauge
   */
  getGauge(name: string): number {
    return this.gauges.get(name) || 0;
  }

  /**
   * Get all metrics as JSON snapshot
   */
  getAll(): MetricsSnapshot {
    const metrics: Record<string, MetricValue> = {};
    const now = new Date().toISOString();

    // Add all counters
    this.counters.forEach((value, name) => {
      metrics[name] = {
        value,
        type: 'counter',
        lastUpdated: now,
      };
    });

    // Add all gauges
    this.gauges.forEach((value, name) => {
      metrics[name] = {
        value,
        type: 'gauge',
        lastUpdated: now,
      };
    });

    return {
      timestamp: now,
      metrics,
    };
  }

  /**
   * Reset all metrics (for testing)
   */
  reset(): void {
    this.counters.clear();
    this.gauges.clear();
    this.initializeMetrics();
  }
}

// Export singleton instance
export const metrics = Metrics.getInstance();
