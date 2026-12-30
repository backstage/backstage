import{r as s,j as e,p as g}from"./iframe-BlsQALJt.js";import{T as h}from"./TestRouter-DroN-TRa.js";import{F as M}from"./Flex-B3qXtMkf.js";import{a,h as c,g as o}from"./Menu-DFJeliLI.js";import{B}from"./BUIProvider-USUFaPIa.js";import{T as j}from"./Text-BUW4buxS.js";import{B as l}from"./Button-BqfLO6r1.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BgevpaSF.js";import"./Autocomplete-DhTZqsYR.js";import"./utils-DhCTgjKc.js";import"./useObjectRef-C-PaOWek.js";import"./keyboard-BY3ZhELh.js";import"./filterDOMProps-DJ9FDx8P.js";import"./openLink-DVq0sGc2.js";import"./getMetaValue-BDK8c999.js";import"./useFocusRing-CXx5C-tO.js";import"./useEvent-BACrYZtd.js";import"./useLabels-C6hfL6xH.js";import"./useLocalizedStringFormatter-0KikILfZ.js";import"./I18nProvider-DaLYAJ2W.js";import"./useControlledState-BsBbttZv.js";import"./Button-B2ypuVEg.js";import"./Label-CJg8VzeF.js";import"./Hidden-DXJcQnBi.js";import"./useLabel-ByC4Ex2X.js";import"./number-BU7AL9Ha.js";import"./useButton-CsXA3phW.js";import"./usePress-BzC7Lco5.js";import"./textSelection-BTb7mPY-.js";import"./useHover-DnsSLGHH.js";import"./useLoadMoreSentinel-2e6HYSiM.js";import"./CollectionBuilder-Bw8_2A04.js";import"./useCollection-Bornvkbo.js";import"./FocusScope-D5evHxdc.js";import"./Input-DmE2BHqw.js";import"./ListBox-BG-c-9k3.js";import"./SelectionIndicator-BWmjQyfw.js";import"./Separator-C80H9OsL.js";import"./Text-Dh23as0z.js";import"./useListState-aLmh2CNc.js";import"./Dialog-DUT7JGxO.js";import"./Heading-D-aT4tnG.js";import"./useOverlayTriggerState-VohiCDOk.js";import"./VisuallyHidden-DM1tgbIj.js";import"./animation-CXfdrkBG.js";import"./SearchField-ChqY6PoD.js";import"./FieldError-DmSBqSQr.js";import"./Form-DIvNlJR3.js";import"./useFormValidation-C2FkspeQ.js";import"./useTextField-BxelNxHn.js";import"./useField-SroiQ33-.js";import"./useFormReset-MRDvmw-j.js";import"./Virtualizer-zS-jX-dU.js";import"./useFilter-DaE_n0Wb.js";import"./index-Dvlul1XW.js";import"./getNodeText-B3gM8hJ2.js";import"./BUIRoutingProvider-C9OpZLZK.js";const d=g.meta({title:"Backstage UI/MenuListBox",component:a,decorators:[r=>e.jsx(h,{children:e.jsx(B,{children:e.jsx(r,{})})})]}),n=d.story({args:{children:null},render:()=>e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{children:[e.jsx(o,{children:"Item 1"}),e.jsx(o,{children:"Item 2"}),e.jsx(o,{children:"Item 3"})]})]})}),m=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState(new Set(["paul"]));return e.jsxs(M,{direction:"column",gap:"2",align:"start",children:[e.jsxs(j,{children:["Selected: ",Array.from(r).join(", ")]}),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{selectionMode:"multiple",selectedKeys:r,onSelectionChange:i,children:[e.jsx(o,{id:"john",children:"John Lennon"},"item1"),e.jsx(o,{id:"paul",children:"Paul McCartney"},"item2"),e.jsx(o,{id:"george",children:"George Harrison"},"item3"),e.jsx(o,{id:"ringo",children:"Ringo Starr"},"item4")]})]})]})}}),p=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}}),u=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,maxHeight:"300px",children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}});n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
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
