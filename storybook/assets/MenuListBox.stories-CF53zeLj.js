import{r as s,j as e,p as g}from"./iframe-jjS6eylU.js";import{T as h}from"./TestRouter-MmKwIIlD.js";import{F as M}from"./Flex-D-OEej5_.js";import{a,h as c,g as o}from"./Menu-BMO43kNH.js";import{B}from"./BUIProvider-C9z9Znal.js";import{T as j}from"./Text-DYcT1_La.js";import{B as l}from"./Button-YzkhCykz.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DaftK5RQ.js";import"./Autocomplete-B_P_x4cC.js";import"./utils-CgYfUuxp.js";import"./useObjectRef-D2Ev3rzQ.js";import"./keyboard-C0siUIgK.js";import"./filterDOMProps-D8vGlrkp.js";import"./openLink-DbbFQ-i4.js";import"./getMetaValue-CDNIumLV.js";import"./useFocusRing-Ci208nbI.js";import"./useEvent-Dj5VW9VC.js";import"./useLabels-B0nMMSsU.js";import"./useLocalizedStringFormatter-BzwAzKGx.js";import"./I18nProvider-rnOrZR3I.js";import"./useControlledState-BNPefBBH.js";import"./Button-Aj1toD23.js";import"./Label-Cp4PCFaA.js";import"./Hidden-ChOPstBT.js";import"./useLabel-B22XEMGN.js";import"./number-BpJKL9Q2.js";import"./useButton-C6_Q6Etp.js";import"./usePress-miOwHerq.js";import"./textSelection-D6bSn2LK.js";import"./useHover-CXpcPMUR.js";import"./useLoadMoreSentinel-CoDvHRbu.js";import"./CollectionBuilder-0diN7SdR.js";import"./useCollection-D1geLDbN.js";import"./FocusScope-ZdkJ2Xts.js";import"./Input-BeLXmAx-.js";import"./ListBox-B1OAsnRw.js";import"./SelectionIndicator-Dzt590Rd.js";import"./Separator-BzO6aV3v.js";import"./Text-JkIJn8ai.js";import"./useListState-ApYEAjPM.js";import"./Dialog-DlMS-C6g.js";import"./Heading-D5U22-sj.js";import"./useOverlayTriggerState-Dd6FZ7-V.js";import"./VisuallyHidden-jvgQhv9C.js";import"./animation-DNWrAyMu.js";import"./SearchField-BPTYBops.js";import"./FieldError-BXDDzOwG.js";import"./Form-DV-h08TX.js";import"./useFormValidation-Dln0gpNc.js";import"./useTextField-C6_wa5_y.js";import"./useField-BAWp1ItM.js";import"./useFormReset-B5Da2p3N.js";import"./Virtualizer-B65KiHZn.js";import"./useFilter-DcU-wkEb.js";import"./index-DSTCsFbJ.js";import"./getNodeText-CWygd63Q.js";import"./BUIRoutingProvider-BaDUM_ik.js";const d=g.meta({title:"Backstage UI/MenuListBox",component:a,decorators:[r=>e.jsx(h,{children:e.jsx(B,{children:e.jsx(r,{})})})]}),n=d.story({args:{children:null},render:()=>e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{children:[e.jsx(o,{children:"Item 1"}),e.jsx(o,{children:"Item 2"}),e.jsx(o,{children:"Item 3"})]})]})}),m=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState(new Set(["paul"]));return e.jsxs(M,{direction:"column",gap:"2",align:"start",children:[e.jsxs(j,{children:["Selected: ",Array.from(r).join(", ")]}),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{selectionMode:"multiple",selectedKeys:r,onSelectionChange:i,children:[e.jsx(o,{id:"john",children:"John Lennon"},"item1"),e.jsx(o,{id:"paul",children:"Paul McCartney"},"item2"),e.jsx(o,{id:"george",children:"George Harrison"},"item3"),e.jsx(o,{id:"ringo",children:"Ringo Starr"},"item4")]})]})]})}}),p=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}}),u=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,maxHeight:"300px",children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}});n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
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
