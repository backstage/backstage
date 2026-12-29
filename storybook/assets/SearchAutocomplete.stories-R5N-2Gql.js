import{aE as z,aF as _,r as s,j as e,aG as M,B as U,p as Z}from"./iframe-DFggDLQ0.js";import{T as K}from"./TestRouter-XghFTqcH.js";import{f as J,g as Q,$ as X}from"./Dialog-BT9l32yQ.js";import{a as Y}from"./Autocomplete-D3AVBBZj.js";import{$ as ee}from"./Button-BXPiNuur.js";import{$ as te}from"./Input-C7SURyV7.js";import{$ as re,a as ae}from"./ListBox-s_F2R570.js";import{$ as ie}from"./SearchField-BkubHmLb.js";import{$ as oe}from"./useOverlayTriggerState-Bb-uIT7W.js";import{Z as ne,A as se,d as B}from"./index-B0fvM41_.js";import{B as le}from"./BUIRoutingProvider-DjwGEfxK.js";import{V as ue}from"./VisuallyHidden-CtAYoB8D.js";import{P as ce}from"./PluginHeader-BhNj-A5c.js";import{B as N}from"./ButtonIcon-u1_Kt-B9.js";import{T as c}from"./Text-CoaU_vYc.js";import{F as O}from"./Flex-oj2sYMS3.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CXPztUnl.js";import"./BUIProvider-ECuJ9-5B.js";import"./utils-BDeqIYzX.js";import"./useObjectRef-LOFLeKVf.js";import"./Heading-D698aCto.js";import"./useCollection-C3J15MtS.js";import"./CollectionBuilder-DPlFf1zz.js";import"./filterDOMProps-DsciZ2qO.js";import"./openLink-Du8f0m7Z.js";import"./Hidden-DUewrXHX.js";import"./keyboard-Xk34DOS4.js";import"./getMetaValue-Bp1S9QOC.js";import"./FocusScope-CvemnyOo.js";import"./useEvent-CkI3C8TI.js";import"./useFocusRing-BC2_2NH6.js";import"./I18nProvider-By0Dn4kf.js";import"./usePress-CaH8MoJJ.js";import"./textSelection-Dpf8aiEl.js";import"./useControlledState-MG1RLIL1.js";import"./useLoadMoreSentinel-C7EFBHEm.js";import"./SelectionIndicator-CDs0lR-2.js";import"./Separator-DP5cIbnJ.js";import"./Text-BlMVpQ4S.js";import"./useLocalizedStringFormatter-T1mfzzll.js";import"./useHover-7tp7dFT9.js";import"./useLabels-C6mJ--EZ.js";import"./VisuallyHidden-Btewrnfn.js";import"./animation-C6nsvywv.js";import"./Label-D885-jyb.js";import"./useLabel-d-scpnUk.js";import"./number-BV21aUUQ.js";import"./useButton-g4upYRTc.js";import"./useListState-Bfjd4C-w.js";import"./FieldError-D63-lqga.js";import"./Form-CU6SZMDp.js";import"./useFormValidation-CmttTq9L.js";import"./useTextField-DjysM43F.js";import"./useField-CjLtPWWt.js";import"./useFormReset-DdZ9-sEt.js";import"./Link-Cv15ullZ.js";import"./useLink-BcGdhsVZ.js";import"./Menu-7Y1bCmBB.js";import"./Virtualizer-CvFJQ_z8.js";import"./useFilter-DwHMWpEo.js";import"./getNodeText-CKvaJWg1.js";import"./Link-D4TXz7g8.js";import"./Tooltip-gmR7BML3.js";import"./useTooltipTriggerState-DyqGvvyl.js";import"./Tabs-TPU6v5Um.js";import"./useHasTabbableChild-lUaqZjvS.js";const k={"bui-SearchAutocomplete":"_bui-SearchAutocomplete_b3w4i_20","bui-SearchAutocompleteSearchField":"_bui-SearchAutocompleteSearchField_b3w4i_55","bui-SearchAutocompleteInput":"_bui-SearchAutocompleteInput_b3w4i_83","bui-SearchAutocompleteClear":"_bui-SearchAutocompleteClear_b3w4i_110","bui-SearchAutocompletePopover":"_bui-SearchAutocompletePopover_b3w4i_134","bui-SearchAutocompleteInner":"_bui-SearchAutocompleteInner_b3w4i_163","bui-SearchAutocompleteListBox":"_bui-SearchAutocompleteListBox_b3w4i_171","bui-SearchAutocompleteItem":"_bui-SearchAutocompleteItem_b3w4i_184","bui-SearchAutocompleteItemContent":"_bui-SearchAutocompleteItemContent_b3w4i_197","bui-SearchAutocompleteLoadingState":"_bui-SearchAutocompleteLoadingState_b3w4i_219","bui-SearchAutocompleteEmptyState":"_bui-SearchAutocompleteEmptyState_b3w4i_220"},F=z()({styles:k,bg:"consumer",classNames:{root:"bui-SearchAutocomplete",searchField:"bui-SearchAutocompleteSearchField",searchFieldInput:"bui-SearchAutocompleteInput",searchFieldClear:"bui-SearchAutocompleteClear",popover:"bui-SearchAutocompletePopover",inner:"bui-SearchAutocompleteInner",listBox:"bui-SearchAutocompleteListBox",loadingState:"bui-SearchAutocompleteLoadingState",emptyState:"bui-SearchAutocompleteEmptyState"},propDefs:{"aria-label":{},"aria-labelledby":{},size:{dataAttribute:!0,default:"small"},placeholder:{default:"Search"},inputValue:{},onInputChange:{},popoverWidth:{},popoverPlacement:{},children:{},isLoading:{},defaultOpen:{},className:{},style:{}}}),pe=z()({styles:k,classNames:{root:"bui-SearchAutocompleteItem",itemContent:"bui-SearchAutocompleteItemContent"},propDefs:{children:{},className:{}}}),de=()=>{const{ownProps:n}=_(F,{});return e.jsx("div",{className:n.classes.emptyState,children:"No results found."})};function u(n){const{ownProps:i,dataAttributes:r}=_(F,n),{classes:a,"aria-label":o,"aria-labelledby":t,inputValue:x,onInputChange:l,placeholder:d,popoverWidth:b,popoverPlacement:q="bottom start",children:$,isLoading:g,defaultOpen:E,style:D}=i,T=s.useRef(null),P=s.useRef(null),R=!!x,H=s.Children.count($)>0;let W="";g?W="Searching":R&&!H&&(W="No results found");const f=oe({defaultOpen:E});return J({ref:P,onInteractOutside:S=>{const G=S.target;T.current?.contains(G)||f.close()},isDisabled:!f.isOpen}),e.jsx(Q.Provider,{value:f,children:e.jsx(le,{children:e.jsxs(Y,{inputValue:x,onInputChange:S=>{l?.(S),S?f.open():f.close()},children:[e.jsx(ie,{className:a.searchField,"aria-label":o??(t?void 0:d),"aria-labelledby":t,"data-size":r["data-size"],onKeyDown:S=>{S.key==="Enter"&&!f.isOpen&&R&&(S.preventDefault(),f.open())},children:e.jsxs("div",{ref:T,className:a.root,...r,style:D,children:[e.jsx("div",{"aria-hidden":"true",children:e.jsx(ne,{})}),e.jsx(te,{className:a.searchFieldInput,placeholder:d}),e.jsx(ee,{className:a.searchFieldClear,style:{visibility:R?"visible":"hidden"},children:e.jsx(se,{})})]})}),e.jsx(X,{ref:P,className:a.popover,triggerRef:T,isNonModal:!0,placement:q,...b?{style:{width:b}}:{},children:e.jsx(M,{children:e.jsx(U,{bg:"neutral",className:a.inner,children:e.jsx(re,{className:a.listBox,autoFocus:"first",shouldFocusOnHover:!0,"aria-busy":g||void 0,"data-stale":g||void 0,renderEmptyState:()=>g?e.jsx("div",{className:a.loadingState,children:"Searching..."}):e.jsx(de,{}),onAction:()=>{f.close()},children:$})})})}),e.jsx(ue,{"aria-live":"polite","aria-atomic":"true",children:W})]})})})}function p(n){const i=_(pe,n),{ownProps:r,restProps:a}=i,{classes:o,children:t}=r;return e.jsx(ae,{textValue:typeof t=="string"?t:void 0,className:o.root,...a,children:e.jsx("div",{className:o.itemContent,children:t})})}u.__docgenInfo={description:`A search input that shows a dropdown list of suggestions as the user types, with loading and empty states.

@public`,methods:[],displayName:"SearchAutocomplete",props:{inputValue:{required:!1,tsType:{name:"string"},description:"The current value of the search input (controlled)."},onInputChange:{required:!1,tsType:{name:"signature",type:"function",raw:"(value: string) => void",signature:{arguments:[{type:{name:"string"},name:"value"}],return:{name:"void"}}},description:"Handler called when the search input value changes."},size:{required:!1,tsType:{name:"union",raw:"'small' | 'medium' | Partial<Record<Breakpoint, 'small' | 'medium'>>",elements:[{name:"literal",value:"'small'"},{name:"literal",value:"'medium'"},{name:"Partial",elements:[{name:"Record",elements:[{name:"union",raw:"'initial' | 'xs' | 'sm' | 'md' | 'lg' | 'xl'",elements:[{name:"literal",value:"'initial'"},{name:"literal",value:"'xs'"},{name:"literal",value:"'sm'"},{name:"literal",value:"'md'"},{name:"literal",value:"'lg'"},{name:"literal",value:"'xl'"}]},{name:"union",raw:"'small' | 'medium'",elements:[{name:"literal",value:"'small'"},{name:"literal",value:"'medium'"}]}],raw:"Record<Breakpoint, 'small' | 'medium'>"}],raw:"Partial<Record<Breakpoint, 'small' | 'medium'>>"}]},description:`The size of the search input.
@defaultValue 'small'`},"aria-label":{required:!1,tsType:{name:"string"},description:"Accessible label for the search input."},"aria-labelledby":{required:!1,tsType:{name:"string"},description:"ID of the element that labels the search input."},placeholder:{required:!1,tsType:{name:"string"},description:"The placeholder text for the search input."},popoverWidth:{required:!1,tsType:{name:"string"},description:`Width of the results popover. Accepts any CSS width value.
When not set, the popover matches the input width.`},popoverPlacement:{required:!1,tsType:{name:"AriaPopoverProps['placement']",raw:"AriaPopoverProps['placement']"},description:`Placement of the results popover relative to the input.
@defaultValue 'bottom start'`},children:{required:!1,tsType:{name:"ReactNode"},description:"The result items to render inside the autocomplete."},isLoading:{required:!1,tsType:{name:"boolean"},description:`Whether results are currently loading.
When true, displays a loading indicator and announces the loading state to screen readers.`},defaultOpen:{required:!1,tsType:{name:"boolean"},description:"Whether the results popover is open by default."},className:{required:!1,tsType:{name:"string"},description:""},style:{required:!1,tsType:{name:"ReactCSSProperties",raw:"React.CSSProperties"},description:""}}};p.__docgenInfo={description:`An individual option item within a SearchAutocomplete dropdown.

@public`,methods:[],displayName:"SearchAutocompleteItem",props:{children:{required:!0,tsType:{name:"ReactNode"},description:""},className:{required:!1,tsType:{name:"string"},description:""},routerOptions:{required:!1,tsType:{name:"signature",type:"object",raw:`{
  /** Replace the current history entry instead of adding one. */
  replace?: boolean;
  /** State associated with the destination history entry. */
  state?: unknown;
}`,signature:{properties:[{key:"replace",value:{name:"boolean",required:!1},description:"Replace the current history entry instead of adding one."},{key:"state",value:{name:"unknown",required:!1},description:"State associated with the destination history entry."}]}},description:"Options passed to the router configured on BUIProvider."}},composes:["Omit"]};const m=Z.meta({title:"Backstage UI/SearchAutocomplete",component:u,argTypes:{size:{control:"select",options:["small","medium"]},placeholder:{control:"text"},popoverWidth:{control:"text"}}}),h=[{id:"apple",name:"Apple",description:"A round fruit"},{id:"banana",name:"Banana",description:"A yellow curved fruit"},{id:"blueberry",name:"Blueberry",description:"A small blue berry"},{id:"cherry",name:"Cherry",description:"A small red stone fruit"},{id:"grape",name:"Grape",description:"Grows in clusters on vines"},{id:"lemon",name:"Lemon",description:"A sour yellow citrus fruit"},{id:"mango",name:"Mango",description:"A tropical stone fruit"},{id:"orange",name:"Orange",description:"A citrus fruit"},{id:"peach",name:"Peach",description:"A fuzzy stone fruit"},{id:"strawberry",name:"Strawberry",description:"A red fruit with seeds on its surface"}],y=m.story({args:{"aria-label":"Search fruits",placeholder:"Search fruits...",style:{maxWidth:"300px"}},render:function(i){const[r,a]=s.useState(""),o=h.filter(t=>t.name.toLowerCase().includes(r.toLowerCase()));return e.jsx(u,{...i,inputValue:r,onInputChange:a,children:o.map(t=>e.jsx(p,{id:t.id,textValue:t.name,children:t.name},t.id))})}}),I=m.story({args:{"aria-label":"Search fruits",placeholder:"Search fruits...",style:{maxWidth:"300px"}},render:function(i){const[r,a]=s.useState(""),o=h.filter(t=>t.name.toLowerCase().includes(r.toLowerCase()));return e.jsx(u,{...i,inputValue:r,onInputChange:a,children:o.map(t=>e.jsxs(p,{id:t.id,textValue:t.name,children:[e.jsx(c,{weight:"bold",children:t.name}),e.jsx(c,{variant:"body-small",color:"secondary",children:t.description})]},t.id))})}}),A=m.story({args:{"aria-label":"Search fruits",placeholder:"Search fruits...",style:{maxWidth:"300px"}},render:function(i){const[r,a]=s.useState(""),[o,t]=s.useState([]),[x,l]=s.useState(!1);return s.useEffect(()=>{if(!r){t([]);return}l(!0);const d=setTimeout(()=>{t(h.filter(b=>b.name.toLowerCase().includes(r.toLowerCase()))),l(!1)},2e3);return()=>clearTimeout(d)},[r]),e.jsx(u,{...i,inputValue:r,onInputChange:a,isLoading:x,children:o.map(d=>e.jsxs(p,{id:d.id,textValue:d.name,children:[e.jsx(c,{weight:"bold",children:d.name}),e.jsx(c,{variant:"body-small",color:"secondary",children:d.description})]},d.id))})}}),V=m.story({args:{"aria-label":"Search fruits",placeholder:"Search fruits...",style:{maxWidth:"300px"}},render:function(i){const[r,a]=s.useState(""),[o,t]=s.useState(null),x=h.filter(l=>l.name.toLowerCase().includes(r.toLowerCase()));return e.jsxs(O,{direction:"column",gap:"4",children:[e.jsx(u,{...i,inputValue:r,onInputChange:a,children:x.map(l=>e.jsx(p,{id:l.id,textValue:l.name,onAction:()=>{t(l.name),a("")},children:l.name},l.id))}),e.jsxs(c,{children:["Last selected: ",o??"none"]})]})}}),w=m.story({args:{"aria-label":"Search",placeholder:"Search..."},render:function(i){const[r,a]=s.useState(""),o=h.filter(t=>t.name.toLowerCase().includes(r.toLowerCase()));return e.jsxs(O,{direction:"row",gap:"4",style:{width:"100%",maxWidth:"600px"},children:[e.jsx(u,{...i,size:"small",inputValue:r,onInputChange:a,children:o.map(t=>e.jsx(p,{id:t.id,textValue:t.name,children:t.name},t.id))}),e.jsx(u,{...i,size:"medium",inputValue:r,onInputChange:a,children:o.map(t=>e.jsx(p,{id:t.id,textValue:t.name,children:t.name},t.id))})]})}}),v=m.story({args:{"aria-label":"Search",placeholder:"Search..."},decorators:[n=>e.jsx(K,{children:e.jsx(n,{})})],render:function(i){const[r,a]=s.useState(""),o=h.filter(t=>t.name.toLowerCase().includes(r.toLowerCase()));return e.jsx(ce,{title:"Title",customActions:e.jsxs(e.Fragment,{children:[e.jsx(N,{"aria-label":"Cactus icon button",icon:e.jsx(B,{}),size:"small",variant:"secondary"}),e.jsx(u,{...i,size:"small",inputValue:r,onInputChange:a,popoverWidth:"400px",children:o.map(t=>e.jsx(p,{id:t.id,textValue:t.name,children:t.name},t.id))}),e.jsx(N,{"aria-label":"Cactus icon button",icon:e.jsx(B,{}),size:"small",variant:"secondary"})]})})}}),C=m.story({args:{"aria-label":"Search fruits",placeholder:"Search fruits...",popoverWidth:"500px",style:{maxWidth:"300px"}},render:function(i){const[r,a]=s.useState(""),o=h.filter(t=>t.name.toLowerCase().includes(r.toLowerCase()));return e.jsx(u,{...i,inputValue:r,onInputChange:a,children:o.map(t=>e.jsxs(p,{id:t.id,textValue:t.name,children:[e.jsx(c,{weight:"bold",children:t.name}),e.jsx(c,{variant:"body-small",color:"secondary",children:t.description})]},t.id))})}}),j=m.story({args:{"aria-label":"Search fruits",placeholder:"Search fruits...",defaultOpen:!0,style:{maxWidth:"300px"}},render:function(i){const[r,a]=s.useState("ap"),o=h.filter(t=>t.name.toLowerCase().includes(r.toLowerCase()));return e.jsx(u,{...i,inputValue:r,onInputChange:a,children:o.map(t=>e.jsxs(p,{id:t.id,textValue:t.name,children:[e.jsx(c,{weight:"bold",children:t.name}),e.jsx(c,{variant:"body-small",color:"secondary",children:t.description})]},t.id))})}}),L=m.story({args:{"aria-label":"Search fruits",placeholder:"Search fruits...",defaultOpen:!0,isLoading:!0,inputValue:"ap",style:{maxWidth:"300px"}},render:function(i){return e.jsx(u,{...i,onInputChange:()=>{},children:h.slice(0,3).map(r=>e.jsxs(p,{id:r.id,textValue:r.name,children:[e.jsx(c,{weight:"bold",children:r.name}),e.jsx(c,{variant:"body-small",color:"secondary",children:r.description})]},r.id))})}});y.input.parameters={...y.input.parameters,docs:{...y.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    'aria-label': 'Search fruits',
    placeholder: 'Search fruits...',
    style: {
      maxWidth: '300px'
    }
  },
  render: function Render(args) {
    const [inputValue, setInputValue] = useState('');
    const filtered = fruits.filter(fruit => fruit.name.toLowerCase().includes(inputValue.toLowerCase()));
    return <SearchAutocomplete {...args} inputValue={inputValue} onInputChange={setInputValue}>
        {filtered.map(fruit => <SearchAutocompleteItem key={fruit.id} id={fruit.id} textValue={fruit.name}>
            {fruit.name}
          </SearchAutocompleteItem>)}
      </SearchAutocomplete>;
  }
})`,...y.input.parameters?.docs?.source}}};I.input.parameters={...I.input.parameters,docs:{...I.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    'aria-label': 'Search fruits',
    placeholder: 'Search fruits...',
    style: {
      maxWidth: '300px'
    }
  },
  render: function Render(args) {
    const [inputValue, setInputValue] = useState('');
    const filtered = fruits.filter(fruit => fruit.name.toLowerCase().includes(inputValue.toLowerCase()));
    return <SearchAutocomplete {...args} inputValue={inputValue} onInputChange={setInputValue}>
        {filtered.map(fruit => <SearchAutocompleteItem key={fruit.id} id={fruit.id} textValue={fruit.name}>
            <Text weight="bold">{fruit.name}</Text>
            <Text variant="body-small" color="secondary">
              {fruit.description}
            </Text>
          </SearchAutocompleteItem>)}
      </SearchAutocomplete>;
  }
})`,...I.input.parameters?.docs?.source}}};A.input.parameters={...A.input.parameters,docs:{...A.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    'aria-label': 'Search fruits',
    placeholder: 'Search fruits...',
    style: {
      maxWidth: '300px'
    }
  },
  render: function Render(args) {
    const [inputValue, setInputValue] = useState('');
    const [items, setItems] = useState<typeof fruits>([]);
    const [isLoading, setIsLoading] = useState(false);
    useEffect(() => {
      if (!inputValue) {
        setItems([]);
        return undefined;
      }
      setIsLoading(true);
      const timeout = setTimeout(() => {
        setItems(fruits.filter(fruit => fruit.name.toLowerCase().includes(inputValue.toLowerCase())));
        setIsLoading(false);
      }, 2000);
      return () => clearTimeout(timeout);
    }, [inputValue]);
    return <SearchAutocomplete {...args} inputValue={inputValue} onInputChange={setInputValue} isLoading={isLoading}>
        {items.map(item => <SearchAutocompleteItem key={item.id} id={item.id} textValue={item.name}>
            <Text weight="bold">{item.name}</Text>
            <Text variant="body-small" color="secondary">
              {item.description}
            </Text>
          </SearchAutocompleteItem>)}
      </SearchAutocomplete>;
  }
})`,...A.input.parameters?.docs?.source}}};V.input.parameters={...V.input.parameters,docs:{...V.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    'aria-label': 'Search fruits',
    placeholder: 'Search fruits...',
    style: {
      maxWidth: '300px'
    }
  },
  render: function Render(args) {
    const [inputValue, setInputValue] = useState('');
    const [selected, setSelected] = useState<string | null>(null);
    const filtered = fruits.filter(fruit => fruit.name.toLowerCase().includes(inputValue.toLowerCase()));
    return <Flex direction="column" gap="4">
        <SearchAutocomplete {...args} inputValue={inputValue} onInputChange={setInputValue}>
          {filtered.map(fruit => <SearchAutocompleteItem key={fruit.id} id={fruit.id} textValue={fruit.name} onAction={() => {
          setSelected(fruit.name);
          setInputValue('');
        }}>
              {fruit.name}
            </SearchAutocompleteItem>)}
        </SearchAutocomplete>
        <Text>Last selected: {selected ?? 'none'}</Text>
      </Flex>;
  }
})`,...V.input.parameters?.docs?.source}}};w.input.parameters={...w.input.parameters,docs:{...w.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    'aria-label': 'Search',
    placeholder: 'Search...'
  },
  render: function Render(args) {
    const [inputValue, setInputValue] = useState('');
    const filtered = fruits.filter(fruit => fruit.name.toLowerCase().includes(inputValue.toLowerCase()));
    return <Flex direction="row" gap="4" style={{
      width: '100%',
      maxWidth: '600px'
    }}>
        <SearchAutocomplete {...args} size="small" inputValue={inputValue} onInputChange={setInputValue}>
          {filtered.map(fruit => <SearchAutocompleteItem key={fruit.id} id={fruit.id} textValue={fruit.name}>
              {fruit.name}
            </SearchAutocompleteItem>)}
        </SearchAutocomplete>
        <SearchAutocomplete {...args} size="medium" inputValue={inputValue} onInputChange={setInputValue}>
          {filtered.map(fruit => <SearchAutocompleteItem key={fruit.id} id={fruit.id} textValue={fruit.name}>
              {fruit.name}
            </SearchAutocompleteItem>)}
        </SearchAutocomplete>
      </Flex>;
  }
})`,...w.input.parameters?.docs?.source}}};v.input.parameters={...v.input.parameters,docs:{...v.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    'aria-label': 'Search',
    placeholder: 'Search...'
  },
  decorators: [Story => <TestRouter>
        <Story />
      </TestRouter>],
  render: function Render(args) {
    const [inputValue, setInputValue] = useState('');
    const filtered = fruits.filter(fruit => fruit.name.toLowerCase().includes(inputValue.toLowerCase()));
    return <PluginHeader title="Title" customActions={<>
            <ButtonIcon aria-label="Cactus icon button" icon={<RiCactusLine />} size="small" variant="secondary" />
            <SearchAutocomplete {...args} size="small" inputValue={inputValue} onInputChange={setInputValue} popoverWidth="400px">
              {filtered.map(fruit => <SearchAutocompleteItem key={fruit.id} id={fruit.id} textValue={fruit.name}>
                  {fruit.name}
                </SearchAutocompleteItem>)}
            </SearchAutocomplete>
            <ButtonIcon aria-label="Cactus icon button" icon={<RiCactusLine />} size="small" variant="secondary" />
          </>} />;
  }
})`,...v.input.parameters?.docs?.source}}};C.input.parameters={...C.input.parameters,docs:{...C.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    'aria-label': 'Search fruits',
    placeholder: 'Search fruits...',
    popoverWidth: '500px',
    style: {
      maxWidth: '300px'
    }
  },
  render: function Render(args) {
    const [inputValue, setInputValue] = useState('');
    const filtered = fruits.filter(fruit => fruit.name.toLowerCase().includes(inputValue.toLowerCase()));
    return <SearchAutocomplete {...args} inputValue={inputValue} onInputChange={setInputValue}>
        {filtered.map(fruit => <SearchAutocompleteItem key={fruit.id} id={fruit.id} textValue={fruit.name}>
            <Text weight="bold">{fruit.name}</Text>
            <Text variant="body-small" color="secondary">
              {fruit.description}
            </Text>
          </SearchAutocompleteItem>)}
      </SearchAutocomplete>;
  }
})`,...C.input.parameters?.docs?.source}}};j.input.parameters={...j.input.parameters,docs:{...j.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    'aria-label': 'Search fruits',
    placeholder: 'Search fruits...',
    defaultOpen: true,
    style: {
      maxWidth: '300px'
    }
  },
  render: function Render(args) {
    const [inputValue, setInputValue] = useState('ap');
    const filtered = fruits.filter(fruit => fruit.name.toLowerCase().includes(inputValue.toLowerCase()));
    return <SearchAutocomplete {...args} inputValue={inputValue} onInputChange={setInputValue}>
        {filtered.map(fruit => <SearchAutocompleteItem key={fruit.id} id={fruit.id} textValue={fruit.name}>
            <Text weight="bold">{fruit.name}</Text>
            <Text variant="body-small" color="secondary">
              {fruit.description}
            </Text>
          </SearchAutocompleteItem>)}
      </SearchAutocomplete>;
  }
})`,...j.input.parameters?.docs?.source}}};L.input.parameters={...L.input.parameters,docs:{...L.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    'aria-label': 'Search fruits',
    placeholder: 'Search fruits...',
    defaultOpen: true,
    isLoading: true,
    inputValue: 'ap',
    style: {
      maxWidth: '300px'
    }
  },
  render: function Render(args) {
    return <SearchAutocomplete {...args} onInputChange={() => {}}>
        {fruits.slice(0, 3).map(fruit => <SearchAutocompleteItem key={fruit.id} id={fruit.id} textValue={fruit.name}>
            <Text weight="bold">{fruit.name}</Text>
            <Text variant="body-small" color="secondary">
              {fruit.description}
            </Text>
          </SearchAutocompleteItem>)}
      </SearchAutocomplete>;
  }
})`,...L.input.parameters?.docs?.source}}};const Ct=["WithItems","WithRichContent","WithAsyncItems","WithSelection","Sizes","InHeader","WithPopoverWidth","OpenByDefault","OpenWithLoading"];export{v as InHeader,j as OpenByDefault,L as OpenWithLoading,w as Sizes,A as WithAsyncItems,y as WithItems,C as WithPopoverWidth,I as WithRichContent,V as WithSelection,Ct as __namedExportsOrder};
