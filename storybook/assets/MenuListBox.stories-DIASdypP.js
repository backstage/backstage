import{r as s,j as e,p as g}from"./iframe-JKEAQgqv.js";import{T as h}from"./TestRouter-BhdGY1yu.js";import{F as M}from"./Flex-CknIJc9Z.js";import{a,h as c,g as o}from"./Menu-BW96Uylw.js";import{B}from"./BUIProvider-Bx2LSctB.js";import{T as j}from"./Text-Dmog7C75.js";import{B as l}from"./Button-JtWWFO5v.js";import"./preload-helper-PPVm8Dsz.js";import"./index-H8_hJWT6.js";import"./Autocomplete-Cys9DygV.js";import"./utils-CFEXL_oF.js";import"./useObjectRef-CVQgzBmI.js";import"./keyboard-BIKt3saE.js";import"./filterDOMProps-D3ytXdYl.js";import"./openLink-BHuhiuNo.js";import"./getMetaValue-CCmEcMF9.js";import"./useFocusRing-DwEcJWft.js";import"./useEvent-yu4fs7K6.js";import"./useLabels-ATCUyhQ7.js";import"./useLocalizedStringFormatter-BbX7vCf8.js";import"./I18nProvider-2GEg0x1u.js";import"./useControlledState-Cl2jDhHE.js";import"./Button-C_eHCUOn.js";import"./Label-CLLdin76.js";import"./Hidden-hZYiuswn.js";import"./useLabel-BseNi7VN.js";import"./number-Dz5LQf61.js";import"./useButton-cYd91GN7.js";import"./usePress-BkXN7C2q.js";import"./textSelection-o5a6Uuyp.js";import"./useHover-Yg3evMYN.js";import"./useLoadMoreSentinel-CRgzbA2W.js";import"./CollectionBuilder-BIIj-two.js";import"./useCollection-PbPNiA_G.js";import"./FocusScope-pfJ5E8qS.js";import"./Input-CgifBNMi.js";import"./ListBox-DtmpcGRR.js";import"./SelectionIndicator-MdTW0FWx.js";import"./Separator-BRHS_vu1.js";import"./Text-BGViSGi6.js";import"./useListState-BPwMLB7c.js";import"./Dialog-BJfDaUlJ.js";import"./Heading-BjssqSaD.js";import"./useOverlayTriggerState-BUhnrOWO.js";import"./VisuallyHidden-BcA7TJRU.js";import"./animation-C1xTAfzJ.js";import"./SearchField-DcZXyVIY.js";import"./FieldError-D4GRAI4b.js";import"./Form-Do7ti_K4.js";import"./useFormValidation-BZhTf37Q.js";import"./useTextField-D9NV1u7S.js";import"./useField-DM8VdVS4.js";import"./useFormReset-CKGR-EuH.js";import"./Virtualizer-B7cKOkQn.js";import"./useFilter-Bg904LJB.js";import"./index-CW48VUp-.js";import"./getNodeText-ioKoIIdM.js";import"./BUIRoutingProvider-CCOoMphu.js";const d=g.meta({title:"Backstage UI/MenuListBox",component:a,decorators:[r=>e.jsx(h,{children:e.jsx(B,{children:e.jsx(r,{})})})]}),n=d.story({args:{children:null},render:()=>e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{children:[e.jsx(o,{children:"Item 1"}),e.jsx(o,{children:"Item 2"}),e.jsx(o,{children:"Item 3"})]})]})}),m=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState(new Set(["paul"]));return e.jsxs(M,{direction:"column",gap:"2",align:"start",children:[e.jsxs(j,{children:["Selected: ",Array.from(r).join(", ")]}),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsxs(c,{selectionMode:"multiple",selectedKeys:r,onSelectionChange:i,children:[e.jsx(o,{id:"john",children:"John Lennon"},"item1"),e.jsx(o,{id:"paul",children:"Paul McCartney"},"item2"),e.jsx(o,{id:"george",children:"George Harrison"},"item3"),e.jsx(o,{id:"ringo",children:"Ringo Starr"},"item4")]})]})]})}}),p=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}}),u=d.story({args:{...n.input.args},render:()=>{const[r,i]=s.useState([]);return s.useEffect(()=>{fetch("https://pokeapi.co/api/v2/pokemon?limit=1000").then(t=>t.json()).then(t=>{i(t.results)}).catch(t=>{console.error("Error fetching Pokemon:",t)})},[]),e.jsxs(a,{isOpen:!0,children:[e.jsx(l,{"aria-label":"Menu",children:"Menu"}),e.jsx(c,{items:r,virtualized:!0,maxHeight:"300px",children:r.map((t,x)=>e.jsx(o,{id:t.name,children:t.name.charAt(0).toUpperCase()+t.name.slice(1)},x))})]})}});n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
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
