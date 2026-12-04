// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes } from '@/app/providers/router'
import RoutePlaceholderView from './RoutePlaceholderView.vue'

describe('RoutePlaceholderView', () => {
  it('renders the route title and honest placeholder copy', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes,
    })
    await router.push('/')
    await router.isReady()

    const wrapper = mount(RoutePlaceholderView, {
      global: { plugins: [router] },
    })

    expect(wrapper.text()).toContain('Dasbor Keuangan (Segera hadir)')
    expect(wrapper.text()).toContain('Halaman ini masih dalam tahap penyiapan')
  })
})
