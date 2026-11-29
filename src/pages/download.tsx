import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Table, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowsCounterClockwiseIcon, CheckCircleIcon } from "@phosphor-icons/react"

const sample_formats = [{label: "MP3", value: "mp3"}, {label: "WAV", value: "wav"}, {label: "OGG", value: "ogg"},]
const sample_bitrate = [{label: "96kb/s", value: "96"}, {label: "128kb/s", value: "128"}, {label: "256kb/s", value: "256"},]
const Download = () => {
  return (
    <div className="flex flex-col gap-2 items-center justify-center w-full p-[10%] h-full">
      <label className="w-full items-end font-black text-2xl border-b-1 border-neutral-900 mb-2">
        Download music
      </label>
      <ButtonGroup className="w-full mb-4">
        <Input placeholder="https://www.youtube.com/watch?v=..." className="focus-visible:ring-0 focus-visible:outline-0" />
        <Button variant="outline" className="rounded-l-none">
          <CheckCircleIcon />
        </Button>
      </ButtonGroup>

      <div className="border-2 rounded-lg border-neutral-900 p-2 flex flex-col items-center justify-center gap-2 w-full h-fit bg-neutral-950">
        <div className="flex items-center justify-center w-full aspect-square border-1 border-neutral-800 rounded-lg bg-neutral-900">
          placeholder music thumbnail
        </div>
        <div className="flex flex-row w-full h-fit items-center justify-between">
          <div className="flex flex-col w-fit max-w-[80%]">
            <p className="font-black text-lg">
              Placeholder Music Title
            </p>
            <p className="text-md font-light text-neutral-300">
              John Doe
            </p>
          </div>
          <div className="flex flex-col items-center justify-center w-[20%] aspect-square border-1 border-neutral-900 rounded-lg">
            <p className="text-lg font-black">
              20
            </p>
            <p className="text-xs font-light">
              MB
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-row gap-2 w-full h-fit">
        <Select items={sample_formats} defaultValue={"mp3"}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel className="bg-transparent hover:bg-neutral-800">
                Format
              </SelectLabel>
              {sample_formats.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Select items={sample_bitrate} defaultValue={"128"}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel className="bg-transparent hover:bg-neutral-800">
                Format
              </SelectLabel>
              {sample_bitrate.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <Button className="flex flex-row gap-4 w-full">
        Convert
        <ArrowsCounterClockwiseIcon />
      </Button>
    </div>
  )
}

export default Download
