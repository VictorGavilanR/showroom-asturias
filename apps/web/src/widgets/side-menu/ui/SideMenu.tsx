import type { ComponentProps, ComponentType, ReactNode, SVGProps } from 'react'
import { ChevronRight, FileText, House, Mail, MapPin, Menu, QrCode } from 'lucide-react'

import { LegalNoticeDialog } from '@/features/legal-notice'
import { ShareQrDialog } from '@/features/share-qr'
import { logoImage } from '@/shared/assets/images'
import { contactChannels } from '@/shared/config'
import { cn } from '@/shared/lib/utils'
import {
  Button,
  InstagramIcon,
  LinkedinIcon,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  WhatsappIcon,
} from '@/shared/ui'

type SideMenuProps = {
  onGoHome: () => void
  onOpenLocation: () => void
}

type SocialLink = {
  label: string
  href: string
  Icon: ComponentType<SVGProps<SVGSVGElement>>
}

const { whatsappNumber, linkedinUrl, instagramUrl, email } = contactChannels

const socialLinks: SocialLink[] = [
  { label: 'WhatsApp', href: whatsappNumber && `https://wa.me/${whatsappNumber}`, Icon: WhatsappIcon },
  { label: 'LinkedIn', href: linkedinUrl, Icon: LinkedinIcon },
  { label: 'Instagram', href: instagramUrl, Icon: InstagramIcon },
  { label: 'Correo electrónico', href: email && `mailto:${email}`, Icon: Mail },
]

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="text-caption px-3 pb-2 short:pb-1 font-semibold tracking-[0.14em] text-muted-foreground uppercase">
      {children}
    </p>
  )
}

type MenuItemProps = ComponentProps<'button'> & {
  icon: ReactNode
  isPending?: boolean
}

/** Navigation row: icon tile styled like the toolbar buttons, label and chevron. */
function MenuItem({ icon, isPending = false, children, className, ...props }: MenuItemProps) {
  return (
    <button
      type="button"
      disabled={isPending}
      className={cn(
        'group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 short:py-1 text-left transition-colors outline-none',
        'hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50',
        'disabled:cursor-not-allowed disabled:hover:bg-transparent',
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          'flex size-11 short:size-9 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground shadow-xs transition-colors [&_svg]:size-5',
          'group-hover:bg-primary group-hover:text-primary-foreground',
          'group-disabled:bg-muted group-disabled:text-muted-foreground group-disabled:group-hover:bg-muted',
        )}
      >
        {icon}
      </span>
      <span
        className={cn(
          'flex-1 font-heading text-[0.95rem] font-semibold tracking-tight text-foreground',
          isPending && 'text-muted-foreground',
        )}
      >
        {children}
      </span>
      {isPending ? (
        <span className="text-caption rounded-full bg-muted px-2 py-0.5 font-medium text-muted-foreground">
          Próximamente
        </span>
      ) : (
        <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      )}
    </button>
  )
}

export function SideMenu({ onGoHome, onOpenLocation }: SideMenuProps) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="glass"
          size="icon-xl"
          aria-label="Abrir menú"
          title="Abrir menú"
        >
          <Menu />
        </Button>
      </SheetTrigger>

      <SheetContent side="left" className="glass glass-strong gap-0 overflow-y-auto border-y-0 border-l-0 bg-(--glass-bg) shadow-(--glass-shadow) p-0 w-[min(20rem,85vw)] sm:max-w-none">
        <SheetHeader className="gap-3 border-b px-6 pt-8 pb-6 short:gap-1.5 short:pt-3 short:pb-3">
          <img src={logoImage} alt="Asturias 3 Departamentos" className="w-40 short:w-24" />
          <span aria-hidden="true" className="h-0.5 w-10 rounded-full bg-brand-secondary short:hidden" />
          <SheetTitle className="sr-only">Menú</SheetTitle>
          <SheetDescription className="text-body-sm">
            Barrio Valle Noble · Departamentos de 2 y 3 dormitorios
          </SheetDescription>
        </SheetHeader>

        <nav aria-label="Principal" className="px-3 pt-6 short:pt-2">
          <SectionLabel>Navegación</SectionLabel>
          <ul className="flex flex-col gap-1">
            <li>
              <SheetClose asChild>
                <MenuItem icon={<House />} onClick={onGoHome}>
                  Inicio
                </MenuItem>
              </SheetClose>
            </li>
            <li>
              <SheetClose asChild>
                <MenuItem icon={<MapPin />} onClick={onOpenLocation}>
                  Ubicación
                </MenuItem>
              </SheetClose>
            </li>
            <li>
              <LegalNoticeDialog
                trigger={<MenuItem icon={<FileText />}>Aviso legal</MenuItem>}
              />
            </li>
            <li>
              <ShareQrDialog trigger={<MenuItem icon={<QrCode />}>Código QR</MenuItem>} />
            </li>
          </ul>
        </nav>

        <SheetFooter className="mt-auto gap-3 border-t px-6 py-6 short:gap-2 short:py-3">
          <div className="short:hidden">
            <SectionLabel>Contacto</SectionLabel>
          </div>
          <ul className="flex flex-wrap gap-2" aria-label="Redes sociales y contacto">
            {socialLinks.map(({ label, href, Icon }) => (
              <li key={label}>
                {href ? (
                  <Button variant="secondary" size="icon-xl" className="shadow-xs short:size-10 hover:bg-primary hover:text-primary-foreground" asChild>
                    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
                      <Icon />
                    </a>
                  </Button>
                ) : (
                  <Button variant="secondary" size="icon-xl" className="short:size-10" disabled aria-label={label} title={label}>
                    <Icon />
                  </Button>
                )}
              </li>
            ))}
          </ul>
          <p className="text-caption text-muted-foreground">
            © {new Date().getFullYear()} Asturias 3. Imágenes referenciales.
          </p>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
