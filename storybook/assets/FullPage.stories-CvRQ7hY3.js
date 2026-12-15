import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-lfC7jl7C.js";import{T as y}from"./TestRouter-VKcIforB.js";import{P as l}from"./PluginHeader-DwY9LL4-.js";import{C as p}from"./Container-CPSYi69g.js";import{T as t}from"./Text-DkJK9vyj.js";import{B as j}from"./BUIProvider-DO5sRq4i.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DlmPeFV2.js";import"./index-BQfQN3U6.js";import"./utils-C8LdJ9dx.js";import"./useObjectRef-BiwgDkDQ.js";import"./useCollection-AdvwxsaO.js";import"./CollectionBuilder-B2EPxfRu.js";import"./filterDOMProps-48ztgx5K.js";import"./Hidden-BHmxfTe0.js";import"./keyboard-NuACM1MS.js";import"./getMetaValue-BGAt79xR.js";import"./FocusScope-xlrgETs-.js";import"./useEvent-Dg4TUMfE.js";import"./useFocusRing-DLd5cX_d.js";import"./I18nProvider-DLFDxFCu.js";import"./usePress-Btf4AdIT.js";import"./textSelection-BKp8C0kn.js";import"./useControlledState-DeK50EMv.js";import"./Link-BIkdDGTB.js";import"./useLink-BLWEDOSH.js";import"./useHover-B68UpH1p.js";import"./useLocalizedStringFormatter-CnQZp5r9.js";import"./Button-LFv3qPK7.js";import"./Label-DB7UZ7a6.js";import"./useLabel-DrYRmrvF.js";import"./useLabels-CDykKoxK.js";import"./number-MtohhvIB.js";import"./useButton-CNKPO-Zn.js";import"./Menu-C2lnZ0nT.js";import"./Autocomplete-DzGfDvPY.js";import"./useLoadMoreSentinel-CuOd-89X.js";import"./Input-vJOiGMx9.js";import"./ListBox-0USDXUFW.js";import"./SelectionIndicator-FLCamrlt.js";import"./Separator-gYBzolLz.js";import"./Text-Dv8EWiYG.js";import"./useListState-BGtCsw0r.js";import"./Dialog-BFhq-85O.js";import"./Heading-VDguMyp-.js";import"./useOverlayTriggerState-BoXdZB7P.js";import"./VisuallyHidden-ByqQFYN0.js";import"./animation-B6vZXyhB.js";import"./SearchField-1zOFkVvw.js";import"./FieldError-B1DdYFeT.js";import"./Form-ArQAZ6_E.js";import"./useFormValidation-BSs-c7mv.js";import"./useTextField-BYZu9MJz.js";import"./useField-DOiRgfMx.js";import"./useFormReset-0TgbE_6r.js";import"./Virtualizer-szOxxjqV.js";import"./useFilter-B24lwBS9.js";import"./getNodeText-B5QdzCjS.js";import"./BUIRoutingProvider-S7FMukBN.js";import"./Link-BtGPOI-n.js";import"./Tooltip-BlHZn4v8.js";import"./useTooltipTriggerState-Cd4K4yjL.js";import"./VisuallyHidden-DMWkotpm.js";import"./Tabs-bYIoPMUb.js";import"./useHasTabbableChild-EV5Ra3lB.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const Oe=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Oe as __namedExportsOrder};
