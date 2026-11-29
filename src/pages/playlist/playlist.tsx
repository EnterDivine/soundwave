import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PlayIcon, PlayPauseIcon } from '@phosphor-icons/react'

const Playlist = () => {
  return (
    <div className='flex flex-col w-full h-full p-[10%]'>
        <p className='font-black text-2xl'>
            Sample Playlist
        </p>
        <Table className='w-full h-full overflow-y-hidden'>
            <TableHeader>
                <TableRow>
                    <TableHead id='play' className='w-px'>
                        <PlayPauseIcon />
                    </TableHead>
                    <TableHead id='name' className='w-full'>
                        Name
                    </TableHead>
                    <TableHead id='duration' className='w-px'>
                        Duration
                    </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody className='overflow-y-auto'>
                <TableRow>
                    <TableCell className='pl-0'>
                        <Button variant={"outline"}>
                            <PlayIcon />
                        </Button>
                    </TableCell>
                    <TableCell>
                        Sample Song
                    </TableCell>
                    <TableCell className='flex flex-row items-center justify-end'>
                        2:48
                    </TableCell>
                </TableRow>
            </TableBody>
        </Table>
    </div>
  )
}

export default Playlist
