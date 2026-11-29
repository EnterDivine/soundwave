import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Input } from "@/components/ui/input"
import { ListMagnifyingGlassIcon } from "@phosphor-icons/react"
import Playlist from "./playlist/playlist"
import { Link } from "react-router"

const Playlists = () => {
  return (
    <div className="flex flex-col w-full h-full p-[10%]">
      <p className='font-black text-2xl mb-4'>
          Playlists
      </p>
      <ButtonGroup className="w-full mb-4">
        <Input className="focus-visible:ring-0 focus-visible:outline-0" />
        <Button variant="outline" className="rounded-l-none">
          <ListMagnifyingGlassIcon /> 
        </Button>
      </ButtonGroup>

      <div className="w-full h-full p-1 border-1 border-neutral-900 rounded-lg overflow-y-auto">
        <Link to={"/playlists/0"}>
          <div className="w-[50%] h-fit border-1 border-neutral-900 rounded-lg p-1">
            <div className="flex flex-row w-full aspect-square bg-neutral-900 rounded-lg">
              <p className="flex text-[clamp(1rem,10cqw,3rem)] w-full h-full items-center justify-center">
                SP
              </p>
            </div>
            <p>
              Sample Playlist
            </p>
          </div>
        </Link>
      </div>
    </div>
  )
}

export default Playlists
