import{r as s,j as e,p as g}from"./iframe-b-099oUY.js";import{T as h}from"./TestRouter-CTIlk6Ar.js";import{F as M}from"./Flex-Be1LH5L6.js";import{a,h as c,g as o}from"./Menu-hXLPk2qv.js";import{B}from"./BUIProvider-Z9tRFW02.js";import{T as j}from"./Text--7o_2VHz.js";import{B as l}from"./Button-95AzzYWk.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BXF8Aip-.js";import"./Autocomplete-DOLrtMhi.js";import"./utils-BcZOjE46.js";import"./useObjectRef-_cdZxeHN.js";import"./keyboard-BL1sCqHe.js";import"./filterDOMProps-BvJXCKk3.js";import"./openLink-CkS9OkJI.js";import"./getMetaValue-5TgIQIFF.js";import"./useFocusRing-DbrzlkJ5.js";import"./useEvent-TAPLmRPe.js";import"./useLabels-8WjaigwA.js";import"./useLocalizedStringFormatter-DoyLLNX9.js";import"./I18nProvider-WUSs6ely.js";import"./useControlledState-DvSs12Vx.js";import"./Button-Bv1Wc5wI.js";import"./Label-BpceP1C4.js";import"./Hidden-MtBgmG93.js";import"./useLabel-CzpsDhnF.js";import"./number-D6TiGdqC.js";import"./useButton-DCNMhMhO.js";import"./usePress-DwJdzKr6.js";import"./textSelection-f2as41uh.js";import"./useHover-BrchwSoU.js";import"./useLoadMoreSentinel-CgfZqeRh.js";import"./CollectionBuilder-CZJJtjVk.js";import"./useCollection-Cm4REWEO.js";import"./FocusScope-CIDgMK7t.js";import"./Input-BsHXdWp1.js";import"./ListBox-BHVKtUFG.js";import"./SelectionIndicator-CxFltHeV.js";import"./Separator-B1TOG1Ro.js";import"./Text-QDC9sxQ6.js";import"./useListState-CVIrZUFx.js";import"./Dialog-DMuJedlB.js";import"./Heading-DTgrn3rm.js";import"./useOverlayTriggerState-Xy90ppLo.js";import"./VisuallyHidden-B9M4FVL-.js";import"./animation-CUwLXcdR.js";import"./SearchField-BLssJQIg.js";import"./FieldError-DVNJipvU.js";import"./Form-CzYXbleE.js";import"./useFormValidation--mOXP5q2.js";import"./useTextField-CzfEc_JX.js";import"./useField-2f06Xi0H.js";import"./useFormReset-B2Q247AH.js";import"./Virtualizer-Cq1EbD9L.js";import"./useFilter-CfAeeWgJ.js";import"./index-DCxf5UiJ.js";import"./getNodeText-NPWBduTq.js";import"./BUIRoutingProvider-6F-VsHTe.js";const d=g.meta({title:"Backstage UI/MenuListBox",component:a,decorators:[r=>e.jsx(h,{children:e.jsx(B,{children:e.jsx(r,{})})})]}),n=d.story({args:{children:null},render:()=>e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{children:[e.jsx(o,{children:"Item 1"}),e.jsx(o,{children:"Item 2"}),e.jsx(o,{children:"Item 3"})]})]})}),m=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState(new Set(["paul"]));return e.jsxs(M,{direction:"column",gap:"2",align:"start",children:[e.jsxs(j,{children:["Selected: ",Array.from(r).join(", ")]}),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{selectionMode:"multiple",selectedKeys:r,onSelectionChange:i,children:[e.jsx(o,{id:"john",children:"John Lennon"},"item1"),e.jsx(o,{id:"paul",children:"Paul McCartney"},"item2"),e.jsx(o,{id:"george",children:"George Harrison"},"item3"),e.jsx(o,{id:"ringo",children:"Ringo Starr"},"item4")]})]})]})}}),p=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}}),u=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,maxHeight:"300px",children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}});n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: null
  },
  render: () => <MenuTrigger isOpen>
      <Button aria-label="Menu">Menu</Button>
      <MenuListBox>
        <MenuListBoxItem>Item 1</MenuListBoxItem>
        <MenuListBoxItem>Item 2</MenuListBoxItem>
        <MenuListBoxItem>Item 3</MenuListBoxItem>
      </MenuListBox>
    </MenuTrigger>
})`,...n.input.parameters?.docs?.source}}};m.input.parameters={...m.input.parameters,docs:{...m.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args
  },
  render: () => {
    const [selected, setSelected] = useState<Selection>(new Set(['paul']));
    return <Flex direction="column" gap="2" align="start">
        <Text>Selected: {Array.from(selected).join(', ')}</Text>
        <MenuTrigger isOpen>
          <Button aria-label="Menu">Menu</Button>
          <MenuListBox selectionMode="multiple" selectedKeys={selected} onSelectionChange={setSelected}>
            <MenuListBoxItem key="item1" id="john">
              John Lennon
            </MenuListBoxItem>
            <MenuListBoxItem key="item2" id="paul">
              Paul McCartney
            </MenuListBoxItem>
            <MenuListBoxItem key="item3" id="george">
              George Harrison
            </MenuListBoxItem>
            <MenuListBoxItem key="item4" id="ringo">
              Ringo Starr
            </MenuListBoxItem>
          </MenuListBox>
        </MenuTrigger>
      </Flex>;
  }
})`,...m.input.parameters?.docs?.source}}};p.input.parameters={...p.input.parameters,docs:{...p.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args
  },
  render: () => {
    const [pokemon, setPokemon] = useState<Array<{
      name: string;
      url: string;
    }>>([]);
    useEffect(() => {
      fetch('https://pokeapi.co/api/v2/pokemon?limit=1000').then(response => response.json()).then(data => {
        setPokemon(data.results);
      }).catch(error => {
        console.error('Error fetching Pokemon:', error);
      });
    }, []);
    return <MenuTrigger isOpen>
        <Button aria-label="Menu">Menu</Button>
        <MenuListBox items={pokemon} virtualized>
          {pokemon.map((p, index) => <MenuListBoxItem key={index} id={p.name}>
              {p.name.charAt(0).toUpperCase() + p.name.slice(1)}
            </MenuListBoxItem>)}
        </MenuListBox>
      </MenuTrigger>;
  }
})`,...p.input.parameters?.docs?.source}}};u.input.parameters={...u.input.parameters,docs:{...u.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args
  },
  render: () => {
    const [pokemon, setPokemon] = useState<Array<{
      name: string;
      url: string;
    }>>([]);
    useEffect(() => {
      fetch('https://pokeapi.co/api/v2/pokemon?limit=1000').then(response => response.json()).then(data => {
        setPokemon(data.results);
      }).catch(error => {
        console.error('Error fetching Pokemon:', error);
      });
    }, []);
    return <MenuTrigger isOpen>
        <Button aria-label="Menu">Menu</Button>
        <MenuListBox items={pokemon} virtualized maxHeight="300px">
          {pokemon.map((p, index) => <MenuListBoxItem key={index} id={p.name}>
              {p.name.charAt(0).toUpperCase() + p.name.slice(1)}
            </MenuListBoxItem>)}
        </MenuListBox>
      </MenuTrigger>;
  }
})`,...u.input.parameters?.docs?.source}}};const ye=["Default","Controlled","Virtualized","VirtualizedMaxHeight"];export{m as Controlled,n as Default,p as Virtualized,u as VirtualizedMaxHeight,ye as __namedExportsOrder};
