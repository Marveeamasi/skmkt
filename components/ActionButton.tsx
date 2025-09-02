'use client';

import Image from "next/image";
import Link from "next/link";
import { IconType } from "react-icons";

interface ActionButtonProps {
  label: string;
  Icon: IconType;
  name: string;
  id: string;
}

export default function ActionButton({label, id, name, Icon}: ActionButtonProps) {

  return (
    <Link href={name==='shop'? `/brand/${id}` : name==='home'? `/` : `/customer`} className="px-5 py-2 rounded-3xl bg-[var(--white)] relative gap-2 text-sm flex items-center text-[var(--black)] font-light border border-[#88888870] cursor-pointer ">
     {name==='home'? 
     <Image width={15} height={15} src={'/logo.webp'} alt="skwermkt logo" className="animate-bounce"/>
     :
     <Icon className="text-lg"/>
    }
     {label}
    </Link>
  );
}