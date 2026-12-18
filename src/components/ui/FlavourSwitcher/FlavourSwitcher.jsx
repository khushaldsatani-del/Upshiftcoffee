'use client'

import Image from 'next/image'
import { FLAVOURS } from '@/data/flavours'
import { useFlavour } from '@/store/useFlavour'
import styles from './FlavourSwitcher.module.css'

/** One box per flavour; picking one spins the can over to that flavour. */
export default function FlavourSwitcher({ className = '' }) {
  const index = useFlavour((s) => s.index)
  const select = useFlavour((s) => s.select)

  return (
    <div className={`${styles.switcher} ${className}`} role="group" aria-label="Choose a flavour">
      {FLAVOURS.map((f, i) => (
        <button
          key={f.id}
          type="button"
          className={styles.box}
          style={{ '--box': f.color }}
          aria-pressed={i === index}
          aria-label={f.name}
          onClick={() => select(i)}
        >
          <Image src={f.box} alt="" fill sizes="(max-width: 767px) 80px, 104px" className={styles.img} />
        </button>
      ))}
    </div>
  )
}
